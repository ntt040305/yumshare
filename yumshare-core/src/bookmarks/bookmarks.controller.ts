import { Controller, Post, Get, Param, Delete, Body, Query, Req, UseGuards } from '@nestjs/common';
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
  create(@Body() createBookmarkDto: CreateBookmarkDto, @Req() req: any) {
    return this.bookmarksService.create(createBookmarkDto, req.user.uid);
  }

  @Get()
  @RateLimit(RateLimits.STANDARD)
  findAll(@Query('recipe_id') recipeId: string | undefined, @Req() req: any) {
    // always the caller's own rows, whatever user_id is asked for
    return this.bookmarksService.findAll({ userId: req.user.uid, recipeId });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.bookmarksService.findOne(id, req.user.uid);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.bookmarksService.remove(id, req.user.uid);
  }
}
