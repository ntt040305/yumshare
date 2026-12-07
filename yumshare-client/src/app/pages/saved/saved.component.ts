import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, switchMap, take } from 'rxjs';
import { EngagementService, SavedRecipe } from '../../services/engagement/engagement.service';
import { selectUserId } from '../../ngrx/auth/auth.selectors';

// "Saved recipes": the signed-in user's bookmarks, each removable with one click
@Component({
  selector: 'app-saved',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './saved.component.html',
  styleUrl: './saved.component.scss',
})
export class SavedComponent implements OnInit {
  items: SavedRecipe[] = [];
  loading = true;

  constructor(
    private store: Store,
    private engagement: EngagementService,
    private router: Router,
  ) {}

  ngOnInit() {
    this.store
      .select(selectUserId)
      .pipe(
        filter((id): id is string => !!id),
        take(1),
        switchMap(id => this.engagement.getMyBookmarks(id)),
      )
      .subscribe({
        next: items => {
          this.items = items;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  open(id: string) {
    this.router.navigate(['/recipe-detail', id]);
  }

  remove(item: SavedRecipe, event: Event) {
    event.stopPropagation();
    this.engagement.removeBookmark(item.bookmarkId).subscribe(() => {
      this.items = this.items.filter(i => i.bookmarkId !== item.bookmarkId);
    });
  }
}
