import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { StorageService } from '../common/services/storage.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import * as admin from 'firebase-admin'

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly storageService: StorageService,
  ) {}

  async verifyToken(idToken: string) {
    try {
      let token = idToken || '';
      if (token.startsWith('Bearer ')) token = token.slice(7);

      const decoded = await admin.auth().verifyIdToken(token);
      const email = decoded.email;
      const displayName = decoded.name || '';
      const photoURL = decoded.picture || null;
      const id = decoded.uid;

      if (!email) {
        throw new HttpException('Email is required from IdToken', HttpStatus.BAD_REQUEST);
      }

      const found = await this.userRepository.findOne({ where: { email } });
      if (found) return found;

      // Nếu chưa có: tạo mới, đảm bảo unique username (thêm hậu tố khi cần)
      const usernameBase = (displayName || email.split('@')[0] || 'user').toLowerCase().replace(/\s+/g, '-');
      let username = usernameBase;
      let suffix = 1;
      while (await this.userRepository.exist({ where: { username } })) {
        username = `${usernameBase}-${suffix++}`;
      }

      return await this.userRepository.save(
        this.userRepository.create({ id, username, email, avatar_url: photoURL as string }),
      );
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new HttpException(err.message || 'Token verification failed', HttpStatus.UNAUTHORIZED);
    }
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      return await this.userRepository.save(this.userRepository.create(createUserDto as Partial<User>));
    } catch (error) {
      throw new HttpException(`Failed to create user: ${error.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async findAll(search?: string): Promise<User[]> {
    try {
      const where = search
        ? [{ username: ILike(`%${search}%`) }, { email: ILike(`%${search}%`) }]
        : undefined;
      return await this.userRepository.find({ where, order: { created_at: 'DESC' } });
    } catch (error) {
      throw new HttpException('Failed to fetch users', HttpStatus.BAD_REQUEST);
    }
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } }).catch(() => null);
    if (!user) throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    try {
      return await this.userRepository.save(Object.assign(user, updateUserDto));
    } catch (error) {
      throw new HttpException('Failed to update user', HttpStatus.BAD_REQUEST);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.userRepository.delete({ id });
    } catch (error) {
      throw new HttpException(`Failed to delete user: ${error.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateStatus(id: string, isOnline: boolean): Promise<User> {
    return this.update(id, { is_online: isOnline, last_seen: new Date() } as UpdateUserDto);
  }

  async uploadAvatar(id: string, file: Express.Multer.File): Promise<User> {
    await this.findOne(id);
    try {
      const uploadResult = await this.storageService.uploadImage(file, `avatars/${id}`);
      return await this.update(id, { avatar_url: uploadResult.mainUrl } as UpdateUserDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException('Failed to upload avatar', HttpStatus.BAD_REQUEST);
    }
  }
}
