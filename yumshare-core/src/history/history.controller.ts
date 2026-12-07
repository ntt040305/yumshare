import { Controller, Post, Get, Param, Delete, Body, Put, Query, Req, UseGuards } from '@nestjs/common';
import { RateLimit, RateLimits } from '../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';
import { HistoryService } from './history.service';
import { CreateHistoryDto } from './dto/create-history.dto';
import { UpdateHistoryDto } from './dto/update-history.dto';

@Controller('history')
@UseGuards(RateLimitGuard)
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Post()
  @RateLimit(RateLimits.STRICT)
  create(@Body() createDto: CreateHistoryDto, @Req() req: any) {
    return this.historyService.create(createDto, req.user.uid);
  }

  @Get()
  @RateLimit(RateLimits.STANDARD)
  findAll(@Query('recipe_id') recipeId: string | undefined, @Req() req: any) {
    // always the caller's own rows, whatever user_id is asked for
    return this.historyService.findAll({ userId: req.user.uid, recipeId });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.historyService.findOne(id, req.user.uid);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateHistoryDto, @Req() req: any) {
    return this.historyService.update(id, updateDto, req.user.uid);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.historyService.remove(id, req.user.uid);
  }
} 