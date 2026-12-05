import { Controller, Post, Get, Put, Delete, Param, Body, UseInterceptors, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, UseGuards } from '@nestjs/common';
import { RateLimit, RateLimits } from '../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { IMAGE_UPLOAD, VIDEO_UPLOAD } from '../common/upload-limits';
import { RecipeStepsService } from './recipe-steps.service';
import { CreateRecipeStepDto } from './dto/create-recipe-step.dto';
import { UpdateRecipeStepDto } from './dto/update-recipe-step.dto';
import { StorageService } from '../common/services/storage.service';

@Controller('recipe-steps')
@UseGuards(RateLimitGuard)
export class RecipeStepsController {
  constructor(
    private readonly recipeStepsService: RecipeStepsService,
    private readonly storageService: StorageService,
  ) {}

  @Post(':recipeId')
  createStep(
    @Param('recipeId') recipeId: string,
    @Body() createStepDto: CreateRecipeStepDto
  ) {
    return this.recipeStepsService.createStep(recipeId, createStepDto);
  }

  @Get('recipe/:recipeId')
  getRecipeSteps(@Param('recipeId') recipeId: string) {
    return this.recipeStepsService.getRecipeSteps(recipeId);
  }

  @Get(':stepId')
  getStepById(@Param('stepId') stepId: string) {
    return this.recipeStepsService.getStepById(stepId);
  }

  @Put(':stepId')
  updateStep(
    @Param('stepId') stepId: string,
    @Body() updateStepDto: UpdateRecipeStepDto
  ) {
    return this.recipeStepsService.updateStep(stepId, updateStepDto);
  }

  @Delete(':stepId')
  deleteStep(@Param('stepId') stepId: string) {
    return this.recipeStepsService.deleteStep(stepId);
  }

  @Post(':recipeId/reorder')
  reorderSteps(
    @Param('recipeId') recipeId: string,
    @Body() body: { stepIds: string[] }
  ) {
    return this.recipeStepsService.reorderSteps(recipeId, body.stepIds);
  }

  @Post(':stepId/image')
  @UseInterceptors(FileInterceptor('image', IMAGE_UPLOAD))
  async uploadStepImage(
    @Param('stepId') stepId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({ fileType: 'image/*' }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    // Upload image to Cloudinary
    const imageUrl = await this.storageService.uploadImage(file, `recipe-steps/${stepId}`);
    
    // Update step with image URL
    return this.recipeStepsService.uploadStepImage(stepId, imageUrl.mainUrl);
  }

  @Post(':stepId/video')
  @UseInterceptors(FileInterceptor('video', VIDEO_UPLOAD))
  async uploadStepVideo(
    @Param('stepId') stepId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 100 * 1024 * 1024 }), // 100MB
          new FileTypeValidator({ fileType: 'video/*' }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    // Upload video to Cloudinary
    const videoUrl = await this.storageService.uploadVideo(file, `recipe-steps/${stepId}`);
    
    // Update step with video URL
    return this.recipeStepsService.uploadStepVideo(stepId, videoUrl);
  }
}
