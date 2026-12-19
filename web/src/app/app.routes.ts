import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Anmelden – Weinkeller',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'settings',
    title: 'Einstellungen – Weinkeller',
    loadComponent: () => import('./pages/settings/settings').then((m) => m.Settings),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Übersicht – Weinkeller',
        loadComponent: () => import('./pages/overview/overview').then((m) => m.Overview),
      },
      {
        path: 'cellar',
        title: 'Keller – Weinkeller',
        loadComponent: () => import('./pages/cellar/cellar').then((m) => m.Cellar),
      },
      {
        path: 'food',
        title: 'Wein zum Essen – Weinkeller',
        loadComponent: () => import('./pages/food-search/food-search').then((m) => m.FoodSearch),
      },
      {
        path: 'grapes',
        title: 'Rebsorten – Weinkeller',
        loadComponent: () => import('./pages/grapes/grapes').then((m) => m.Grapes),
      },
      {
        path: 'origins',
        title: 'Länder & Regionen – Weinkeller',
        loadComponent: () => import('./pages/origins/origins').then((m) => m.Origins),
      },
      {
        path: 'add',
        title: 'Hinzufügen – Weinkeller',
        loadComponent: () => import('./pages/add-wine/add-wine').then((m) => m.AddWine),
      },
      {
        path: 'watchlist',
        title: 'Merkliste – Weinkeller',
        loadComponent: () => import('./pages/watchlist/watchlist').then((m) => m.Watchlist),
      },
      {
        path: 'wines/new',
        title: 'Wein hinzufügen – Weinkeller',
        loadComponent: () => import('./pages/wine-new/wine-new').then((m) => m.WineNew),
      },
      {
        path: 'wines/:id/edit',
        title: 'Wein bearbeiten – Weinkeller',
        loadComponent: () => import('./pages/wine-edit/wine-edit').then((m) => m.WineEdit),
      },
      {
        path: 'wines/:id',
        title: 'Wein – Weinkeller',
        loadComponent: () => import('./pages/wine-detail/wine-detail').then((m) => m.WineDetail),
      },
      {
        path: 'drafts',
        title: 'Entwürfe – Weinkeller',
        loadComponent: () => import('./pages/drafts/drafts').then((m) => m.Drafts),
      },
      {
        path: 'drafts/:id',
        title: 'Entwurf prüfen – Weinkeller',
        loadComponent: () => import('./pages/draft-review/draft-review').then((m) => m.DraftReview),
      },
      {
        path: 'shelf-capture',
        title: 'Regal fotografieren – Weinkeller',
        loadComponent: () => import('./pages/shelf-capture/shelf-capture').then((m) => m.ShelfCapture),
      },
      {
        path: 'shelf-photos',
        title: 'Regalfotos – Weinkeller',
        loadComponent: () => import('./pages/shelf-photos/shelf-photos').then((m) => m.ShelfPhotos),
      },
      {
        path: 'cellar-room',
        title: 'Kellerraum – Weinkeller',
        loadComponent: () => import('./pages/cellar-room/cellar-room').then((m) => m.CellarRoomPage),
      },
      {
        path: 'racks',
        title: 'Regale – Weinkeller',
        loadComponent: () => import('./pages/racks/racks').then((m) => m.Racks),
      },
      {
        path: 'racks/:id',
        title: 'Regal – Weinkeller',
        loadComponent: () => import('./pages/rack-detail/rack-detail').then((m) => m.RackDetail),
      },
      {
        path: 'more',
        title: 'Mehr – Weinkeller',
        loadComponent: () => import('./pages/more/more').then((m) => m.More),
      },
      {
        path: 'archive',
        title: 'Archiv – Weinkeller',
        loadComponent: () => import('./pages/archive/archive').then((m) => m.Archive),
      },
      {
        path: 'feed',
        title: 'Feed – Weinkeller',
        loadComponent: () => import('./pages/feed/feed').then((m) => m.Feed),
      },
      {
        path: 'friends',
        title: 'Freunde – Weinkeller',
        loadComponent: () => import('./pages/friends/friends').then((m) => m.Friends),
      },
      {
        path: 'users/:id',
        title: 'Profil – Weinkeller',
        loadComponent: () => import('./pages/user-profile/user-profile').then((m) => m.UserProfile),
      },
      {
        path: 'tastings',
        title: 'Verkostungen – Weinkeller',
        loadComponent: () => import('./pages/tastings/tastings').then((m) => m.Tastings),
      },
      {
        path: 'tastings/new',
        title: 'Verkostung erfassen – Weinkeller',
        loadComponent: () => import('./pages/tastings/tasting-edit').then((m) => m.TastingEdit),
      },
      {
        path: 'tastings/photo',
        title: 'Verkostung per Foto – Weinkeller',
        loadComponent: () => import('./pages/tastings/tasting-photo').then((m) => m.TastingPhoto),
      },
      {
        path: 'tastings/:id/edit',
        title: 'Verkostung bearbeiten – Weinkeller',
        loadComponent: () => import('./pages/tastings/tasting-edit').then((m) => m.TastingEdit),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
