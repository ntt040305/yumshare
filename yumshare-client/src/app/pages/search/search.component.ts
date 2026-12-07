import { Component, OnInit, OnDestroy } from '@angular/core';
import { Store } from '@ngrx/store';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, combineLatest, debounceTime, distinctUntilChanged, takeUntil, startWith, map, Subscription } from 'rxjs';
import { Recipe } from '../../models/recipe.model';
import { Category } from '../../models/category.model';
import { RecipeService } from '../../services/recipe/recipe.service';
import * as RecipeActions from '../../ngrx/recipe/recipe.actions';
import { selectSearchResults, selectSearchLoading, selectSearchError, selectRecipeState, selectSearchQuery, selectAllRecipes, selectRecipesLoading, selectRecipesError, selectPaginatedRecipes, selectPaginatedRecipesLoading, selectPaginatedRecipesError } from '../../ngrx/recipe/recipe.selectors';
import { AsyncPipe, CommonModule, NgClass, NgFor, NgIf } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { CardComponent } from '../../components/card/card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    CommonModule,
    MatProgressSpinnerModule,
    AsyncPipe,
    TranslatePipe,
    CardComponent,
  ],
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss'],
})
export class SearchComponent implements OnInit, OnDestroy {
  keyword: string = '';
  selectedCategory: string = '';
  difficulty: string = '';
  minRating = 0;
  sort: 'newest' | 'oldest' | 'quick' | 'title' = 'newest';
  searchType: 'recipe' | 'author' = 'recipe';
  categories: Category[] = [];
  isDropdownOpen: boolean = false;
  
  // NgRx observables
  searchResults$: Observable<Recipe[]>;
  searchLoading$: Observable<boolean>;
  searchError$: Observable<string | null>;
  recipeState$: Observable<any>;
  searchQuery$: Observable<string>;
  allRecipes$: Observable<Recipe[]>;
  recipesLoading$: Observable<boolean>;
  recipesError$: Observable<string | null>;
  paginatedRecipes$: Observable<any>;
  paginatedRecipesLoading$: Observable<boolean>;
  paginatedRecipesError$: Observable<string | null>;
  
  // Reactive search subjects
  private searchSubject = new Subject<string>();
  private categorySubject = new Subject<string>();
  private pageSubject = new Subject<number>();
  private destroy$ = new Subject<void>();
  private subscriptions: Subscription[] = [];
  
  // Pagination
  pageSize = 9;
  currentPage = 1;
  totalPages = 0;
  visiblePages: number[] = [];
  showEllipsis = false;
  displayedResults$: Observable<Recipe[]>;

  constructor(
    private store: Store,
    private router: Router,
    private route: ActivatedRoute,
    private recipeService: RecipeService,
    private translate: TranslateService
  ) {
    this.searchResults$ = this.store.select(selectSearchResults);
    this.searchLoading$ = this.store.select(selectSearchLoading);
    this.searchError$ = this.store.select(selectSearchError);
    this.searchQuery$ = this.store.select(selectSearchQuery);
    this.recipeState$ = this.store.select(selectRecipeState);
    this.allRecipes$ = this.store.select(selectAllRecipes);
    this.recipesLoading$ = this.store.select(selectRecipesLoading);
    this.recipesError$ = this.store.select(selectRecipesError);
    this.paginatedRecipes$ = this.store.select(selectPaginatedRecipes);
    this.paginatedRecipesLoading$ = this.store.select(selectPaginatedRecipesLoading);
    this.paginatedRecipesError$ = this.store.select(selectPaginatedRecipesError);
    
    // Create displayed results observable that uses paginated results from backend
    this.displayedResults$ = combineLatest([
      this.paginatedRecipes$,
      this.searchResults$,
      this.allRecipes$
    ]).pipe(
      map(([paginatedRecipes, searchResults, allRecipes]) => {
        if (paginatedRecipes) {
          // Use paginated results from backend
          this.currentPage = paginatedRecipes.current_page;
          this.totalPages = paginatedRecipes.total_pages;
          this.updateVisiblePages();
          
          
          return paginatedRecipes.data;
        } else if (searchResults.length > 0) {
          // Fallback to search results
          this.currentPage = 1;
          this.totalPages = 1;
          this.updateVisiblePages();
          
          
          return searchResults;
        } else {
          // Fallback to all recipes (initial state)
          this.currentPage = 1;
          this.totalPages = 1;
          this.updateVisiblePages();
          
          
          return allRecipes;
        }
      })
    );
  }

  ngOnInit() {
    // Deep links from the home page: /search?q=...&category=<id>
    const params = this.route.snapshot.queryParamMap;
    this.keyword = params.get('q') ?? '';
    this.selectedCategory = params.get('category') ?? '';

    if (this.keyword || this.selectedCategory) {
      this.performSearch();
    } else {
      // Load all recipes initially with pagination
      this.store.dispatch(RecipeActions.loadPaginatedRecipes({
        page: 1,
        size: this.pageSize,
        orderBy: 'created_at',
        order: 'DESC'
      }));
    }

    // Load categories from RecipeService
    this.subscriptions.push(
      this.recipeService.getCategories().subscribe({
        next: (response: any) => {
          this.categories = response.data;
        },
        error: (error: any) => console.error('Error loading categories:', error),
      })
    );


    // Setup reactive search with debouncing
    this.setupReactiveSearch();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    
    // Unsubscribe from all subscriptions
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
    this.subscriptions = [];
    this.store.dispatch(RecipeActions.clearSearchResults());
  }

  private setupReactiveSearch() {
    // Remove automatic search on input changes
    // Only search when explicitly triggered by user actions

    // Subscribe to search errors for better error handling
    this.subscriptions.push(
      this.searchError$.pipe(
        takeUntil(this.destroy$)
      ).subscribe(error => {
        if (error) {
          console.error('Search error:', error);
          // You can add toast notification or other error handling here
        }
      })
    );

    // Subscribe to search loading state
    this.subscriptions.push(
      this.searchLoading$.pipe(
        takeUntil(this.destroy$)
      ).subscribe(loading => {
        if (loading) {
          // Search in progress
        }
      })
    );
  }

  updateVisiblePages() {
    const maxVisible = 3;
    let start = Math.max(1, this.currentPage - 1);
    let end = Math.min(this.totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    this.visiblePages = [];
    for (let i = start; i <= end; i++) {
      this.visiblePages.push(i);
    }
    this.showEllipsis = this.totalPages > end;
  }

  goToPage(page: number) {
    this.currentPage = page;
    this.performSearch(false); // Don't reset page when paginating
    this.scrollToTop(); // Scroll to top when changing page
  }

  prevPage() {
    if (this.currentPage > 1) this.goToPage(this.currentPage - 1);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) this.goToPage(this.currentPage + 1);
  }

  onSearch() {
    this.performSearch();
    this.scrollToTop(); // Scroll to top when performing new search
  }

  onKeywordChange() {
    // Remove automatic search - only update the keyword value
    // Search will be triggered only when user clicks Search button
  }

  onCategoryChange() {
    // Remove automatic search - only update the category value
    // Search will be triggered only when user clicks Search button
  }

  onSearchTypeChange() {
    // Clear category when switching to author search
    if (this.searchType === 'author') {
      this.selectedCategory = '';
    }
    // Clear search results when switching search type
    this.store.dispatch(RecipeActions.clearSearchResults());
    // Close dropdown when switching search type
    this.isDropdownOpen = false;
  }

  toggleDropdown() {
    if (this.searchType !== 'author') {
      this.isDropdownOpen = !this.isDropdownOpen;
    }
  }

  selectCategory(categoryId: string) {
    this.selectedCategory = categoryId;
    this.isDropdownOpen = false;
  }

  getSelectedCategoryName(): string {
    if (!this.selectedCategory) {
      return this.translate.instant('All Categories');
    }
    const category = this.categories.find(c => c.id === this.selectedCategory);
    return category ? category.name : this.translate.instant('All Categories');
  }

  getSearchPlaceholder(): string {
      return this.searchType === 'author' 
        ? this.translate.instant('Enter author username...') 
        : this.translate.instant('Search recipes by name, ingredients...');
  }

  private readonly sortModes: Record<string, { orderBy: string; order: 'ASC' | 'DESC' }> = {
    newest: { orderBy: 'created_at', order: 'DESC' },
    oldest: { orderBy: 'created_at', order: 'ASC' },
    quick: { orderBy: 'total_cooking_time', order: 'ASC' },
    title: { orderBy: 'title', order: 'ASC' },
  };

  setMinRating(value: number) {
    this.minRating = value;
    this.onSearch();
  }

  setDifficulty(level: string) {
    this.difficulty = level;
    this.onSearch();
  }

  onSortChange(value: string) {
    this.sort = value as typeof this.sort;
    this.onSearch();
  }

  private performSearch(resetPage: boolean = true) {
    // Reset to first page when performing new search (not when paginating)
    if (resetPage) {
      this.currentPage = 1;
    }
    
    // Determine search parameters based on search type
    let query = '';
    let author = '';
    let category = '';
    
    if (this.searchType === 'author') {
      // Search by author
      author = this.keyword.trim();
      category = ''; // Don't use category filter when searching by author
    } else {
      // Search by recipe
      query = this.keyword.trim();
      category = this.selectedCategory;
    }
    
    this.store.dispatch(
      RecipeActions.searchRecipes({
        query: query,
        category: category,
        author: author,
        difficulty: this.searchType === 'recipe' ? this.difficulty : '',
        rating: this.searchType === 'recipe' && this.minRating ? this.minRating : undefined,
        page: this.currentPage,
        size: this.pageSize,
        ...this.sortModes[this.sort]
      })
    );
  }

  clearSearch() {
    // Reset form fields
    this.keyword = '';
    this.selectedCategory = '';
    this.difficulty = '';
    this.minRating = 0;
    this.sort = 'newest';
    this.searchType = 'recipe';
    
    // Reset pagination
    this.currentPage = 1;
    this.totalPages = 0;
    this.visiblePages = [];
    this.showEllipsis = false;
    
    // Clear search results first
    this.store.dispatch(RecipeActions.clearSearchResults());
    
    // Then reload all recipes with pagination to get back to initial state
    setTimeout(() => {
      this.store.dispatch(RecipeActions.loadPaginatedRecipes({
        page: 1,
        size: this.pageSize,
        orderBy: 'created_at',
        order: 'DESC'
      }));
    }, 100);
    
    this.scrollToTop(); // Scroll to top when clearing search
  }

  loadInitialRecipes() {
    this.store.dispatch(RecipeActions.loadPaginatedRecipes({
      page: 1,
      size: this.pageSize,
      orderBy: 'created_at',
      order: 'DESC'
    }));
  }

  // Get loading state
  getLoadingState() {
    return combineLatest([
      this.searchLoading$,
      this.recipesLoading$
    ]).pipe(
      map(([searchLoading, recipesLoading]) => searchLoading || recipesLoading)
    );
  }

  // Get search statistics
  getSearchStats() {
    return combineLatest([
      this.paginatedRecipes$,
      this.searchResults$,
      this.allRecipes$,
      this.searchQuery$,
      this.searchLoading$,
      this.searchError$
    ]).pipe(
      map(([paginatedRecipes, searchResults, allRecipes, query, loading, error]) => {
        if (paginatedRecipes) {
          return {
            totalResults: paginatedRecipes.total,
            currentQuery: query,
            isLoading: loading,
            hasError: !!error,
            errorMessage: error,
            currentPage: paginatedRecipes.current_page,
            totalPages: paginatedRecipes.total_pages
          };
        } else {
          const results = searchResults.length > 0 ? searchResults : allRecipes;
          return {
            totalResults: results.length,
            currentQuery: searchResults.length > 0 ? query : '', // Only show query if we have search results
            isLoading: loading,
            hasError: !!error,
            errorMessage: error,
            currentPage: 1,
            totalPages: 1
          };
        }
      })
    );
  }

  // Methods for card functionality
  toggleFavorite(recipe: Recipe) {
    // TODO: Dispatch action để cập nhật trạng thái yêu thích
  }

  shareRecipe(recipe: Recipe) {
    const url = `${window.location.origin}/recipe-detail/${recipe.id}`;
    const title = recipe.title || this.translate.instant('YumShare Recipe');
    const text = `Check out this recipe: ${title}`;
    if (navigator.share) {
      navigator.share({ title, text, url })
        .catch(err => {
          // Share failed - could show toast notification
        });
    } else {
      // Fallback: copy link to clipboard
      navigator.clipboard.writeText(url).then(() => {
        alert(this.translate.instant('Link copied to clipboard!'));
      });
    }
  }

  viewRecipe(recipeId: string) {
    this.store.dispatch(RecipeActions.loadRecipeById({ id: recipeId }));
    this.router.navigate(['/recipe-detail', recipeId]);
  }

  getDifficultyLabel(difficulty: any): string {
    if (difficulty === 1 || difficulty === '1' || difficulty?.toLowerCase?.() === 'easy') return this.translate.instant('Easy');
    if (difficulty === 2 || difficulty === '2' || difficulty?.toLowerCase?.() === 'medium') return this.translate.instant('Medium');
    if (difficulty === 3 || difficulty === '3' || difficulty?.toLowerCase?.() === 'hard') return this.translate.instant('Hard');
    return difficulty || this.translate.instant('Unknown');
  }

  getDifficultyClass(difficulty: any): string {
    if (difficulty === 1 || difficulty === '1' || difficulty?.toLowerCase?.() === 'easy') return 'easy';
    if (difficulty === 2 || difficulty === '2' || difficulty?.toLowerCase?.() === 'medium') return 'medium';
    if (difficulty === 3 || difficulty === '3' || difficulty?.toLowerCase?.() === 'hard') return 'hard';
    return '';
  }

  private scrollToTop() {
    // Scroll to top of the search container
    const searchContainer = document.getElementById('search-container');
    if (searchContainer) {
      searchContainer.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    } else {
      // Fallback: scroll to top of window
      window.scrollTo({ 
        top: 0, 
        behavior: 'smooth' 
      });
    }
  }
}
