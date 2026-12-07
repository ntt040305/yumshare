import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RatingSummary {
  average: number;
  count: number;
  mine: number; // the signed-in user's own score, 0 when none
}

export interface SavedRecipe {
  bookmarkId: string;
  id: string;
  title: string;
  image_url: string | null;
}

// Star ratings and saved recipes, both backed by the API's ?user_id= / ?recipe_id= filters.
@Injectable({ providedIn: 'root' })
export class EngagementService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getRatingSummary(recipeId: string, userId?: string): Observable<RatingSummary> {
    return this.http.get<any[]>(`${this.base}/ratings`, { params: { recipe_id: recipeId } }).pipe(
      map(rows => {
        const scores = (rows ?? []).map(r => Number(r.rating)).filter(n => n > 0);
        const mine = (rows ?? []).find(r => userId && r.user?.id === userId);
        return {
          average: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
          count: scores.length,
          mine: mine ? Number(mine.rating) : 0,
        };
      }),
    );
  }

  // The server keeps one rating per user and recipe, so rating again just replaces the score
  rate(userId: string, recipeId: string, rating: number): Observable<unknown> {
    return this.http.post(`${this.base}/ratings`, { user_id: userId, recipe_id: recipeId, rating });
  }

  getBookmarkId(userId: string, recipeId: string): Observable<string | null> {
    return this.http
      .get<any[]>(`${this.base}/bookmarks`, { params: { user_id: userId, recipe_id: recipeId } })
      .pipe(map(rows => rows?.[0]?.id ?? null));
  }

  addBookmark(userId: string, recipeId: string): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.base}/bookmarks`, { user_id: userId, recipe_id: recipeId });
  }

  removeBookmark(bookmarkId: string): Observable<unknown> {
    return this.http.delete(`${this.base}/bookmarks/${bookmarkId}`);
  }

  getMyBookmarks(userId: string): Observable<SavedRecipe[]> {
    return this.http.get<any[]>(`${this.base}/bookmarks`, { params: { user_id: userId } }).pipe(
      map(rows =>
        (rows ?? [])
          .filter(r => r.recipe?.id)
          .map(r => ({ bookmarkId: r.id, id: r.recipe.id, title: r.recipe.title, image_url: r.recipe.image_url })),
      ),
    );
  }
}
