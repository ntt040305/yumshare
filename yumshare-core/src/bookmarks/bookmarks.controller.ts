import { Controller, Post, Get, Param, Delete, Body, Query, UseGuards } from '@nestjs/common';
import { RateLimit, RateLimits } from '../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';
import { BookmarksService } from './bookmarks.service';
import { CreateBookmarkDto } from './dto/create-bookmark.dto/create-bookmark.dto';

@Controller('bookmarks')
@UseGuards(RateLimitGuard)
export class BookmarksController {
  constructor(private readonly bookmarksService: BookmarksService) {}

  @Post()
  @RateLimit(RateLimits.STRICT)
  create(@Body() createBookmarkDto: CreateBookmarkDto) {
    return this.bookmarksService.create(createBookmarkDto);
  }

  @Get()
  @RateLimit(RateLimits.STANDARD)
  findAll(@Query('user_id') userId?: string, @Query('recipe_id') recipeId?: string) {
    return this.bookmarksService.findAll({ userId, recipeId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookmarksService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.bookmarksService.remove(id);
  }
}
