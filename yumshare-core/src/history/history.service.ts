import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { History } from './entities/history.entity';
import { CreateHistoryDto } from './dto/create-history.dto';
import { UpdateHistoryDto } from './dto/update-history.dto';
import { User } from '../auth/entities/user.entity';
import { Recipe } from '../recipes/entities/recipe.entity/recipe.entity';

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(History)
    private readonly historyRepository: Repository<History>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Recipe)
    private readonly recipeRepository: Repository<Recipe>,
  ) {}

  async create(createDto: CreateHistoryDto, uid: string) {
    if (createDto.user_id !== uid) throw new ForbiddenException('You can only act as yourself');
    const user = await this.userRepository.findOne({ where: { id: createDto.user_id } });
    const recipe = await this.recipeRepository.findOne({ where: { id: createDto.recipe_id } });
    if (!user || !recipe) throw new NotFoundException('User or Recipe not found');
    const history = this.historyRepository.create({ user, recipe });
    return this.historyRepository.save(history);
  }

  findAll(filter: { userId?: string; recipeId?: string } = {}) {
    return this.historyRepository.find({ 
      where: {
        ...(filter.userId ? { user: { id: filter.userId } } : {}),
        ...(filter.recipeId ? { recipe: { id: filter.recipeId } } : {}),
      },
      order: { viewed_at: 'DESC' },
      relations: ['user', 'recipe'],
      select: {
        id: true,
        viewed_at: true,
        user: {
          id: true,
          username: true,
          avatar_url: true
        },
        recipe: {
          id: true,
          title: true,
          image_url: true
        }
      }
    });
  }

  async findOne(id: string, uid: string) {
    const row = await this.historyRepository.findOne({ 
      where: { id }, 
      relations: ['user', 'recipe'],
      select: {
        id: true,
        user: {
          id: true,
          username: true,
          avatar_url: true
        },
        recipe: {
          id: true,
          title: true,
          image_url: true
        }
      }
    });
    if (row && row.user?.id !== uid) throw new ForbiddenException('Not yours');
    return row;
  }

  async update(id: string, updateDto: UpdateHistoryDto, uid: string) {
    // Không có trường nào để update, chỉ trả về bản ghi hiện tại
    return this.findOne(id, uid);
  }

  async remove(id: string, uid: string) {
    const history = await this.historyRepository.findOne({ where: { id }, relations: ['user'] });
    if (!history) return null;
    if (history.user?.id !== uid) throw new ForbiddenException('Not yours');
    await this.historyRepository.remove(history);
    return { deleted: true };
  }
} 