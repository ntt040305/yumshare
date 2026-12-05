import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { ImageCompressionService } from './image-compression.service';

type ResourceType = 'image' | 'video';

// Talks to the Cloudinary REST API directly (Node 18+ fetch/FormData), so no SDK dependency.
// ponytail: video uploads go as a single request; Cloudinary free caps that at ~100MB (use chunked upload beyond).
@Injectable()
export class StorageService {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly logger = new Logger(StorageService.name);

  constructor(
    private configService: ConfigService,
    private readonly imageCompressionService: ImageCompressionService,
  ) {
    this.cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME') || '';
    this.apiKey = this.configService.get<string>('CLOUDINARY_API_KEY') || '';
    this.apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET') || '';

    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      throw new Error('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET must be provided');
    }
  }

  private sign(params: Record<string, string>): string {
    const toSign = Object.keys(params)
      .sort()
      .map(k => `${k}=${params[k]}`)
      .join('&');
    return createHash('sha1').update(toSign + this.apiSecret).digest('hex');
  }

  private async call(resourceType: ResourceType, action: 'upload' | 'destroy', params: Record<string, string>, file?: { data: Buffer; mime: string }) {
    const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
    const form = new FormData();
    for (const [k, v] of Object.entries(signed)) form.append(k, v);
    form.append('api_key', this.apiKey);
    form.append('signature', this.sign(signed));
    if (file) form.append('file', new Blob([new Uint8Array(file.data)], { type: file.mime }), 'file');

    const res = await fetch(`https://api.cloudinary.com/v1_1/${this.cloudName}/${resourceType}/${action}`, {
      method: 'POST',
      body: form,
    });
    const body: any = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.error?.message || `Cloudinary ${action} failed (${res.status})`);
    return body;
  }

  private async toBuffer(file: Express.Multer.File): Promise<Buffer> {
    if (file.buffer) return file.buffer;
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      file.stream.on('data', (c: Buffer) => chunks.push(c));
      file.stream.on('end', () => resolve(Buffer.concat(chunks)));
      file.stream.on('error', reject);
    });
  }

  private publicId(folderPath: string, suffix = ''): string {
    return `${folderPath}${suffix}/${Date.now()}-${Math.random().toString(36).substring(2)}`;
  }

  /** Upload an image (compressed with sharp first) plus an optional thumbnail */
  async uploadImage(file: Express.Multer.File, folderPath: string): Promise<{ mainUrl: string; thumbnailUrl?: string }> {
    try {
      const imageBuffer = await this.toBuffer(file);
      const options = this.imageCompressionService.getOptimalCompressionOptions(file.size);
      const { compressed, thumbnail } = await this.imageCompressionService.compressImage(imageBuffer, options);

      const main = await this.call('image', 'upload', { public_id: this.publicId(folderPath) }, {
        data: compressed,
        mime: `image/${options.format || 'jpeg'}`,
      });

      let thumbnailUrl: string | undefined;
      if (thumbnail) {
        try {
          const thumb = await this.call('image', 'upload', { public_id: this.publicId(folderPath, '/thumbnails') }, {
            data: thumbnail,
            mime: 'image/jpeg',
          });
          thumbnailUrl = thumb.secure_url;
        } catch (e) {
          this.logger.warn(`Thumbnail upload failed: ${e.message}`);
        }
      }

      return { mainUrl: main.secure_url, thumbnailUrl };
    } catch (error) {
      this.logger.error(`Failed to upload image: ${error.message}`);
      throw new BadRequestException(`Failed to upload image: ${error.message}`);
    }
  }

  async uploadVideo(file: Express.Multer.File, folderPath: string): Promise<string> {
    try {
      const data = await this.toBuffer(file);
      const res = await this.call('video', 'upload', { public_id: this.publicId(folderPath) }, { data, mime: file.mimetype });
      return res.secure_url;
    } catch (error) {
      this.logger.error(`Failed to upload video: ${error.message}`);
      throw new BadRequestException(`Failed to upload video: ${error.message}`);
    }
  }

  /** https://res.cloudinary.com/<cloud>/<type>/upload/v123/<public_id>.<ext> -> public_id; null for other hosts */
  private parsePublicId(url: string): string | null {
    const m = url?.match(/^https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
    return m ? m[1] : null;
  }

  private async destroy(url: string, type: ResourceType): Promise<void> {
    const publicId = this.parsePublicId(url);
    if (!publicId) return; // not one of ours
    try {
      await this.call(type, 'destroy', { public_id: publicId });
    } catch (error) {
      this.logger.error(`Error deleting ${type}: ${error.message}`);
    }
  }

  async deleteVideo(videoUrl: string): Promise<void> {
    await this.destroy(videoUrl, 'video');
  }

  async deleteImage(imageUrl: string): Promise<void> {
    await this.destroy(imageUrl, 'image');
  }
}
