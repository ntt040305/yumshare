import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ShareModule } from '../../shared/share.module';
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
    TranslatePipe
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
    private router: Router,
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

  // Category ids differ per database, so resolve them by name once categories arrive
  private loadSections(categories: Category[]) {
    if (this.sectionsLoaded || !categories?.length) return;
    this.sectionsLoaded = true;
    const idOf = (re: RegExp) => categories.find(c => re.test(c.name))?.id;
    const main = idOf(/main/i), bev = idOf(/bever|drink/i), des = idOf(/dessert/i), snk = idOf(/snack/i);
    if (main) this.store.dispatch(recipeActions.getRecipesByCategoryMainCourses({ categoryId: main }));
    if (bev) this.store.dispatch(recipeActions.getRecipesByCategoryBeverages({ categoryId: bev }));
    if (des) this.store.dispatch(recipeActions.getRecipesByCategoryDesserts({ categoryId: des }));
    if (snk) this.store.dispatch(recipeActions.getRecipesByCategorySnacks({ categoryId: snk }));
  }

  carouselImages: string[] = [
    'https://d3design.vn/uploads/Food_menu_web_banner_social_media_banner_template_Free_Psd7.jpg',
    'https://cms.piklab.vn/resources/Tai%20nguyen%20Piklab/File%20design%20TMDT/piklab539.jpg',
    // 'https://img.pikbest.com/templates/20240714/delicious-food-menu-facebook-cover-and-web-banner-template_10667180.jpg!w700wp',
    'https://www.brantbeacon.ca/wp-content/uploads/2024/02/https___cdn.evbuc_.com_images_666355159_279435315055_1_original.jpeg'

  ];

  currentImageIndex = 0;
  private intervalId: any;

  ngOnInit() {
    this.intervalId = setInterval(() => {
      this.nextImage();
    }, 3000);

    this.subscriptions.push(
      this.category$.subscribe(categories => this.loadSections(categories))
    );

   this.subscriptions.push(
    this.paginatedRecipes$.subscribe(paginatedRecipes => {
      this.paginatedRecipes = paginatedRecipes;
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

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  nextImage() {
    this.currentImageIndex = (this.currentImageIndex + 1) % this.carouselImages.length;
  }

  prevImage() {
    this.currentImageIndex =
      (this.currentImageIndex - 1 + this.carouselImages.length) % this.carouselImages.length;
  }

  nextTodayDish() {
    this.router.navigate(['/search']).then();
  }

  viewAllMainCourses() {
    this.router.navigate(['/search']).then();
  }

  viewAllBeverages() {
    this.router.navigate(['/search']).then();
  }

  viewAllDesserts() {
    this.router.navigate(['/search']).then();
  }

  viewAllSnacks() {
    this.router.navigate(['/search']).then();
  }

  categoryClick(category: Category) {
    this.router.navigate(['/search']).then();
  }

  // Hàm chuyển đổi ngôn ngữ runtime (nếu cần)
  switchLang(lang: string) {
    this.translate.use(lang);
  }
}