import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ShareModule } from '../../shared/share.module';
import { RevealDirective } from '../../directives/reveal/reveal.directive';
import {CardComponent} from '../../components/card/card.component';
import {Router} from '@angular/router';
import {select, Store} from '@ngrx/store';
import {RecipeState} from '../../ngrx/recipe';
import { Observable, Subscription } from 'rxjs';
import { Category, Recipe } from '../../models';
import * as categoryActions from '../../ngrx/category/category.actions';
import * as recipeActions from '../../ngrx/recipe/recipe.actions';
import { CategoryState } from '../../ngrx/category/category.state';
import { loadRecipeLikeCount } from '../../ngrx/likes/likes.actions';


// NGX-TRANSLATE
import { TranslateService } from '@ngx-translate/core';
// import { TranslateModule } from '@ngx-translate/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    MatProgressSpinnerModule,
    ShareModule,
    CardComponent,
    TranslatePipe,
    RevealDirective
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit, OnDestroy {
  category$!: Observable<Category[]>;
  paginatedRecipes$!: Observable<any>;
  paginatedRecipes: any;
  
  mainCourses$!: Observable<{ data: Recipe[], total: number } | null>;
  mainCourses: Recipe[] = [];

  beverages$!: Observable<{ data: Recipe[], total: number } | null>;
  beverages: Recipe[] = [];

  desserts$!: Observable<{ data: Recipe[], total: number } | null>;
  desserts: Recipe[] = [];

  snacks$!: Observable<{ data: Recipe[], total: number } | null>;
  snacks: Recipe[] = [];

  subscriptions: Subscription[] = [];

  constructor(
    public router: Router,
    private store: Store<{ recipe: RecipeState, category: CategoryState }>,
    private translate: TranslateService // Để dùng switchLang nếu muốn
  ) {
        translate.addLangs(['en', 'vi']);

    this.category$ = this.store.select(state => state.category.activeCategories);
    this.paginatedRecipes$ = this.store.select(state => state.recipe.paginatedRecipes);
    this.mainCourses$ = this.store.select(state => state.recipe.getRecipesByCategoryMainCourses);
    this.beverages$ = this.store.select(state => state.recipe.getRecipesByCategoryBeverages);
    this.desserts$ = this.store.select(state => state.recipe.getRecipesByCategoryDesserts);
    this.snacks$ = this.store.select(state => state.recipe.getRecipesByCategorySnacks);

    this.store.dispatch(categoryActions.loadActiveCategories());
    this.store.dispatch(recipeActions.loadPaginatedRecipes({ page: 1, size: 10 }));
  }

  private sectionsLoaded = false;
  private sectionIds: Record<string, string | undefined> = {};
  heroQuery = '';

  // Category ids differ per database, so resolve them by name once categories arrive
  private loadSections(categories: Category[]) {
    if (this.sectionsLoaded || !categories?.length) return;
    this.sectionsLoaded = true;
    const idOf = (re: RegExp) => categories.find(c => re.test(c.name))?.id;
    const main = idOf(/main/i), bev = idOf(/bever|drink/i), des = idOf(/dessert/i), snk = idOf(/snack/i);
    this.sectionIds = { main, bev, des, snk };
    if (main) this.store.dispatch(recipeActions.getRecipesByCategoryMainCourses({ categoryId: main }));
    if (bev) this.store.dispatch(recipeActions.getRecipesByCategoryBeverages({ categoryId: bev }));
    if (des) this.store.dispatch(recipeActions.getRecipesByCategoryDesserts({ categoryId: des }));
    if (snk) this.store.dispatch(recipeActions.getRecipesByCategorySnacks({ categoryId: snk }));
  }

  ngOnInit() {
    this.subscriptions.push(
      this.category$.subscribe(categories => this.loadSections(categories))
    );

   this.subscriptions.push(
    this.paginatedRecipes$.subscribe(paginatedRecipes => {
      this.paginatedRecipes = paginatedRecipes;
      const list = Array.isArray(paginatedRecipes?.data) ? paginatedRecipes.data : [];
      this.featuredLead = list[0] ?? null;
      this.featuredRest = list.slice(1, 5);
      if (this.paginatedRecipes && !Array.isArray(this.paginatedRecipes.data)) {
        this.paginatedRecipes.data = [];
      }
    })
  );
  this.subscriptions.push(
  this.mainCourses$.subscribe(data => {
    // Handle different data structures
    if (Array.isArray(data?.data)) {
      this.mainCourses = data.data;
    } else if (Array.isArray(data)) {
      this.mainCourses = data;
    } else if (data?.data && typeof data.data === 'object' && 'data' in data.data) {
      // Handle nested object: {data: {data: [...]}}
      this.mainCourses = Array.isArray((data.data as any).data) ? (data.data as any).data : [];
    } else {
      this.mainCourses = [];
    }
    })
  );

  this.subscriptions.push(
    this.beverages$.subscribe(data => {
      // Handle different data structures
      if (Array.isArray(data?.data)) {
        this.beverages = data.data;
      } else if (Array.isArray(data)) {
        this.beverages = data;
      } else if (data?.data && typeof data.data === 'object' && 'data' in data.data) {
        // Handle nested object: {data: {data: [...]}}
        this.beverages = Array.isArray((data.data as any).data) ? (data.data as any).data : [];
      } else {
        this.beverages = [];
      }
    })
  );

  this.subscriptions.push(
    this.desserts$.subscribe(data => {
      // Handle different data structures
      if (Array.isArray(data?.data)) {
        this.desserts = data.data;
      } else if (Array.isArray(data)) {
        this.desserts = data;
      } else if (data?.data && typeof data.data === 'object' && 'data' in data.data) {
        // Handle nested object: {data: {data: [...]}}
        this.desserts = Array.isArray((data.data as any).data) ? (data.data as any).data : [];
      } else {
        this.desserts = [];
      }
    })
  );

  this.subscriptions.push(
    this.snacks$.subscribe(data => {
      // Handle different data structures
      if (Array.isArray(data?.data)) {
        this.snacks = data.data;
      } else if (Array.isArray(data)) {
        this.snacks = data;
      } else if (data?.data && typeof data.data === 'object' && 'data' in data.data) {
        // Handle nested object: {data: {data: [...]}}
        this.snacks = Array.isArray((data.data as any).data) ? (data.data as any).data : [];
      } else {
        this.snacks = [];
      }
    })
  );
  }

  // plain fields, updated only when new data arrives (a getter would hand the card a new array every cycle)
  featuredLead: Recipe | null = null;
  featuredRest: Recipe[] = [];

  openRecipe(id: string) {
    this.router.navigate(['/recipe-detail', id]).then();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  explore() {
    this.router.navigate(['/search']).then();
  }

  onHeroSearch() {
    const q = this.heroQuery.trim();
    this.router.navigate(['/search'], { queryParams: q ? { q } : {} }).then();
  }

  private openCategory(categoryId?: string) {
    this.router.navigate(['/search'], { queryParams: categoryId ? { category: categoryId } : {} }).then();
  }

  // Local photos per category name; categories without one render as a flat tile
  private readonly categoryImages: [RegExp, string][] = [
    [/main/i, 'photo-2.jpg'],
    [/appetizer|starter/i, 'photo-4.jpg'],
    [/soup/i, 'soup.jpg'],
    [/salad/i, 'salad.jpg'],
    [/dessert/i, 'cat-dessert.jpg'],
    [/bever|drink/i, 'photo-3.jpg'],
    [/breakfast/i, 'photo-5.jpg'],
    [/snack/i, 'cat-snack.jpg'],
  ];

  categoryImage(name: string): string | null {
    const hit = this.categoryImages.find(([re]) => re.test(name));
    return hit ? `url(assets/${hit[1]})` : null;
  }

  nextTodayDish() {
    this.router.navigate(['/search']).then();
  }

  viewAllMainCourses() {
    this.openCategory(this.sectionIds['main']);
  }

  viewAllBeverages() {
    this.openCategory(this.sectionIds['bev']);
  }

  viewAllDesserts() {
    this.openCategory(this.sectionIds['des']);
  }

  viewAllSnacks() {
    this.openCategory(this.sectionIds['snk']);
  }

  categoryClick(category: Category) {
    this.openCategory(category.id);
  }

  // Hàm chuyển đổi ngôn ngữ runtime (nếu cần)
  switchLang(lang: string) {
    this.translate.use(lang);
  }
}