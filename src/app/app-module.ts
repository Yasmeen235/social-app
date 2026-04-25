import { NgModule, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule, provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ToastrModule } from 'ngx-toastr';
import { provideHttpClient, withFetch, withInterceptorsFromDi } from '@angular/common/http';
import {
  LucideAngularModule, Home, Search, Bell, Menu, X, ArrowLeft, Heart, MessageSquare,
  UserPlus, CheckCircle, ThumbsUp, MoreHorizontal, PenSquare, Trash2, Share2,
  Bookmark, BookmarkCheck, Globe, Users, Lock, Image, Smile, Camera, FileText,
  Mail, LogOut, KeyRound, ShieldCheck, Zap, User, UserCircle, Briefcase, Eye,
  Github, BellRing, Sparkles, PlusCircle, ChevronDown, Copy, Facebook, Send, Settings, Twitter,
  Pencil, CornerUpLeft, ChevronUp, Repeat2, ExternalLink
} from 'lucide-angular';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { Navbar } from './components/navbar/navbar';
import { PostCard } from './components/post-card/post-card';
import { CommentCard } from './components/comment-card/comment-card';
import { CreatePostModal } from './components/create-post-modal/create-post-modal';
import { EditPostModal } from './components/edit-post-modal/edit-post-modal';
import { ConfirmModal } from './components/confirm-modal/confirm-modal';
import { ShareModal } from './components/share-modal/share-modal';
import { SuggestedFriends } from './components/suggested-friends/suggested-friends';
import { Skeletons } from './components/skeletons/skeletons';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Home as HomeComponent } from './pages/home/home';
import { Profile } from './pages/profile/profile';
import { PostDetails } from './pages/post-details/post-details';
import { Notifications } from './pages/notifications/notifications';
import { ChangePassword } from './pages/change-password/change-password';
import { AllSuggestedFriends } from './pages/all-suggested-friends/all-suggested-friends';

@NgModule({
  declarations: [
    App, Navbar, PostCard, CommentCard, CreatePostModal, EditPostModal, ConfirmModal, ShareModal, SuggestedFriends, Skeletons,
    Login, Register, HomeComponent, Profile, PostDetails, Notifications, ChangePassword, AllSuggestedFriends
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    LucideAngularModule.pick({
      "Home": Home, "Search": Search, "Bell": Bell, "Menu": Menu, "X": X,
      "ArrowLeft": ArrowLeft, "Heart": Heart, "MessageSquare": MessageSquare,
      "UserPlus": UserPlus, "CheckCircle": CheckCircle, "ThumbsUp": ThumbsUp,
      "MoreHorizontal": MoreHorizontal, "PenSquare": PenSquare, "Trash2": Trash2,
      "Share2": Share2, "Bookmark": Bookmark, "BookmarkCheck": BookmarkCheck,
      "Globe": Globe, "Users": Users, "Lock": Lock, "Image": Image, "Smile": Smile,
      "Camera": Camera, "FileText": FileText, "Mail": Mail, "LogOut": LogOut,
      "KeyRound": KeyRound, "ShieldCheck": ShieldCheck, "Zap": Zap, "User": User,
      "UserCircle": UserCircle, "Briefcase": Briefcase, "Eye": Eye,
      "Github": Github, "BellRing": BellRing, "Sparkles": Sparkles, "PlusCircle": PlusCircle,
      "ChevronDown": ChevronDown, "Copy": Copy, "Facebook": Facebook, "Send": Send,
      "Settings": Settings, "Twitter": Twitter,
      "Pencil": Pencil, "CornerUpLeft": CornerUpLeft, "ChevronUp": ChevronUp,
      "Repeat2": Repeat2, "ExternalLink": ExternalLink
    }),
    ToastrModule.forRoot({
      positionClass: 'toast-top-right',
      preventDuplicates: true,
      timeOut: 3500,
      closeButton: true,
      toastClass: 'Toastify__toast',
      iconClasses: {
        error: 'Toastify__toast--error',
        info: 'Toastify__toast--info',
        success: 'Toastify__toast--success',
        warning: 'Toastify__toast--warning',
      }
    })
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch(), withInterceptorsFromDi())
  ],
  bootstrap: [App]
})
export class AppModule { }
