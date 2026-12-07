import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ViewedRecipe {
  id: string;
  title: string;
  image_url: string | null;
}

@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly url = `${environment.apiUrl}/history`;

  constructor(private http: HttpClient) {}

  // One write per recipe per browser session, so reloading does not pile up rows
  recordView(userId: string, recipeId: string): void {
    const key = `viewed:${userId}:${recipeId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // storage unavailable: just record
    }
    this.http.post(this.url, { user_id: userId, recipe_id: recipeId }).subscribe({ error: () => {} });
  }

  // The API returns newest first; keep one entry per recipe
  getMyHistory(userId: string): Observable<ViewedRecipe[]> {
    if (!userId) return of([]);
    return this.http.get<any[]>(this.url, { params: { user_id: userId } }).pipe(
      map(rows => {
        const seen = new Set<string>();
        const out: ViewedRecipe[] = [];
        for (const row of rows ?? []) {
          if (!row.recipe?.id || seen.has(row.recipe.id)) continue;
          seen.add(row.recipe.id);
          out.push({ id: row.recipe.id, title: row.recipe.title, image_url: row.recipe.image_url });
        }
        return out;
      }),
    );
  }
}
