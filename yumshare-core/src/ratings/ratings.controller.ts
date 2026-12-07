import { Controller, Post, Get, Param, Delete, Body, Put, Query, Req, UseGuards } from '@nestjs/common';
import { RateLimit, RateLimits } from '../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';
import { RatingsService } from './ratings.service';
import { CreateRatingDto } from './dto/create-rating.dto/create-rating.dto';
import { UpdateRatingDto } from './dto/update-rating.dto/update-rating.dto';

@Controller('ratings')
@UseGuards(RateLimitGuard)
export class RatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  @Post()
  @RateLimit(RateLimits.STRICT)
  create(@Body() createRatingDto: CreateRatingDto, @Req() req: any) {
    return this.ratingsService.create(createRatingDto, req.user.uid);
  }

  @Get()
  @RateLimit(RateLimits.STANDARD)
  findAll(@Query('user_id') userId?: string, @Query('recipe_id') recipeId?: string) {
    return this.ratingsService.findAll({ userId, recipeId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ratingsService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateRatingDto: UpdateRatingDto, @Req() req: any) {
    return this.ratingsService.update(id, updateRatingDto, req.user.uid);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.ratingsService.remove(id, req.user.uid);
  }
}
