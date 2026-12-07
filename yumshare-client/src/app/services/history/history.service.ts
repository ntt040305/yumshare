import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ViewedRecipe {
  id: string;
  title: string;
  image_url: string | null;
}

// The backend only offers "list everything" for history, so filtering by user happens here.
// ponytail: fine for a small community; ask for a ?user_id= filter on GET /history before this grows.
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

  // Newest first, one entry per recipe (the list API does not return timestamps, so insertion order is used)
  getMyHistory(userId: string): Observable<ViewedRecipe[]> {
    if (!userId) return of([]);
    return this.http.get<any[]>(this.url).pipe(
      map(rows => {
        const seen = new Set<string>();
        const out: ViewedRecipe[] = [];
        for (const row of [...(rows ?? [])].reverse()) {
          if (row.user?.id !== userId || !row.recipe?.id || seen.has(row.recipe.id)) continue;
          seen.add(row.recipe.id);
          out.push({ id: row.recipe.id, title: row.recipe.title, image_url: row.recipe.image_url });
        }
        return out;
      }),
    );
  }
}
