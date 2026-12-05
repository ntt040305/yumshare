import { Controller, Post, Get, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IMAGE_UPLOAD } from '../common/upload-limits';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { StorageService } from '../common/services/storage.service';
import { QueryOptsDto } from '../common/dto/query-opts.dto';
import { RateLimit, RateLimits } from '../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';

@Controller('categories')
@UseGuards(RateLimitGuard)
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @RateLimit(RateLimits.STRICT)
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Get()
  @RateLimit(RateLimits.STANDARD)
  findAll(@Query() queryOpts: QueryOptsDto, @Query('withRecipes') withRecipes?: string) {
    if (withRecipes === 'true') {
      return this.categoriesService.findAllWithRecipes();
    }
    return this.categoriesService.findAll(queryOpts);
  }

  @Get('stats')
  getCategoryStats() {
    return this.categoriesService.getCategoryStats();
  }

  @Get('search')
  searchCategories(@Query() queryOpts: QueryOptsDto) {
    return this.categoriesService.searchCategories(queryOpts);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  @Get(':id/recipes')
  getCategoryRecipes(@Param('id') id: string, @Query() queryOpts: QueryOptsDto) {
    return this.categoriesService.getCategoryRecipes(id, queryOpts);
  }

  @Get(':id/recipe-count')
  getCategoryRecipeCount(@Param('id') id: string) {
    return this.categoriesService.getCategoryRecipeCount(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateCategoryDto: UpdateCategoryDto) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }

  @Post(':id/image')
  @UseInterceptors(FileInterceptor('image', IMAGE_UPLOAD))
  async uploadCategoryImage(
    @Param('id') id: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), // 5MB
          new FileTypeValidator({ fileType: 'image/*' }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    // Upload image to Cloudinary
    const imageUrl = await this.storageService.uploadImage(file, `categories/${id}`);
    
    // Update category with image URL
    return this.categoriesService.update(id, { image_url: imageUrl.mainUrl });
  }
}
