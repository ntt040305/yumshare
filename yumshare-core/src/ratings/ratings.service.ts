import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rating } from './entities/rating.entity/rating.entity';
import { CreateRatingDto } from './dto/create-rating.dto/create-rating.dto';
import { UpdateRatingDto } from './dto/update-rating.dto/update-rating.dto';
import { User } from '../auth/entities/user.entity';
import { Recipe } from '../recipes/entities/recipe.entity/recipe.entity';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(Rating)
    private readonly ratingRepository: Repository<Rating>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Recipe)
    private readonly recipeRepository: Repository<Recipe>,
  ) {}

  async create(createRatingDto: CreateRatingDto, uid: string) {
    if (createRatingDto.user_id !== uid) throw new ForbiddenException('You can only rate as yourself');
    const user = await this.userRepository.findOne({ where: { id: createRatingDto.user_id } });
    const recipe = await this.recipeRepository.findOne({ where: { id: createRatingDto.recipe_id } });
    if (!user || !recipe) throw new NotFoundException('User or Recipe not found');

    // one rating per user and recipe: rating again replaces the earlier score
    const existing = await this.ratingRepository.findOne({ where: { user: { id: user.id }, recipe: { id: recipe.id } } });
    if (existing) {
      existing.rating = createRatingDto.rating;
      if (createRatingDto.comment !== undefined) existing.comment = createRatingDto.comment;
      return this.ratingRepository.save(existing);
    }

    const rating = this.ratingRepository.create({
      user,
      recipe,
      rating: createRatingDto.rating,
      comment: createRatingDto.comment,
    });
    return this.ratingRepository.save(rating);
  }

  findAll(filter: { userId?: string; recipeId?: string } = {}) {
    return this.ratingRepository.find({ 
      where: {
        ...(filter.userId ? { user: { id: filter.userId } } : {}),
        ...(filter.recipeId ? { recipe: { id: filter.recipeId } } : {}),
      },
      relations: ['user', 'recipe'],
      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,
        updated_at: true,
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

  findOne(id: string) {
    return this.ratingRepository.findOne({ 
      where: { id }, 
      relations: ['user', 'recipe'],
      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,
        updated_at: true,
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

  async update(id: string, updateRatingDto: UpdateRatingDto, uid: string) {
    const rating = await this.ratingRepository.findOne({ where: { id }, relations: ['user'] });
    if (!rating) return null;
    if (rating.user?.id !== uid) throw new ForbiddenException('Not your rating');
    // only the score and comment can change, never who or what was rated
    if (updateRatingDto.rating !== undefined) rating.rating = updateRatingDto.rating;
    if (updateRatingDto.comment !== undefined) rating.comment = updateRatingDto.comment;
    return this.ratingRepository.save(rating);
  }

  async remove(id: string, uid: string) {
    const rating = await this.ratingRepository.findOne({ where: { id }, relations: ['user'] });
    if (!rating) return null;
    if (rating.user?.id !== uid) throw new ForbiddenException('Not your rating');
    await this.ratingRepository.remove(rating);
    return { deleted: true };
  }
}
