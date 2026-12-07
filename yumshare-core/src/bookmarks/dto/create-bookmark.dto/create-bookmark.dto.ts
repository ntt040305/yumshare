import { IsString, IsUUID } from 'class-validator';

export class CreateBookmarkDto {
  // users.id is a Firebase uid, not a UUID
  @IsString()
  user_id: string;

  @IsUUID()
  recipe_id: string;
}
