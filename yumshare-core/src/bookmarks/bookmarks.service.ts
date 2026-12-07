import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bookmark } from './entities/bookmark.entity/bookmark.entity';
import { CreateBookmarkDto } from './dto/create-bookmark.dto/create-bookmark.dto';
import { UpdateBookmarkDto } from './dto/update-bookmark.dto/update-bookmark.dto';
import { User } from '../auth/entities/user.entity';
import { Recipe } from '../recipes/entities/recipe.entity/recipe.entity';

@Injectable()
export class BookmarksService {
  constructor(
    @InjectRepository(Bookmark)
    private readonly bookmarkRepository: Repository<Bookmark>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Recipe)
    private readonly recipeRepository: Repository<Recipe>,
  ) {}

  async create(createBookmarkDto: CreateBookmarkDto, uid: string) {
    if (createBookmarkDto.user_id !== uid) throw new ForbiddenException('You can only act as yourself');
    const user = await this.userRepository.findOne({ where: { id: createBookmarkDto.user_id } });
    const recipe = await this.recipeRepository.findOne({ where: { id: createBookmarkDto.recipe_id } });
    if (!user || !recipe) throw new NotFoundException('User or Recipe not found');

    // saving twice returns the existing bookmark instead of piling up duplicates
    const existing = await this.bookmarkRepository.findOne({ where: { user: { id: user.id }, recipe: { id: recipe.id } } });
    if (existing) return existing;

    const bookmark = this.bookmarkRepository.create({ user, recipe });
    return this.bookmarkRepository.save(bookmark);
  }

  findAll(filter: { userId?: string; recipeId?: string } = {}) {
    return this.bookmarkRepository.find({ 
      where: {
        ...(filter.userId ? { user: { id: filter.userId } } : {}),
        ...(filter.recipeId ? { recipe: { id: filter.recipeId } } : {}),
      },
      relations: ['user', 'recipe'],
      select: {
        id: true,
        created_at: true,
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
    const row = await this.bookmarkRepository.findOne({ 
      where: { id }, 
      relations: ['user', 'recipe'],
      select: {
        id: true,
        created_at: true,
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

  async update(id: string, updateBookmarkDto: UpdateBookmarkDto, uid: string) {
    // Usually nothing to update for a bookmark, but method is here for completeness
    return this.findOne(id, uid);
  }

  async remove(id: string, uid: string) {
    const bookmark = await this.bookmarkRepository.findOne({ where: { id }, relations: ['user'] });
    if (!bookmark) return null;
    if (bookmark.user?.id !== uid) throw new ForbiddenException('Not yours');
    await this.bookmarkRepository.remove(bookmark);
    return { deleted: true };
  }
}
