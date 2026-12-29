import {providePrimeNG} from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import {definePreset} from '@primeuix/themes';
const controls=providePrimeNG({theme:{
  preset:definePreset(Aura,{semantic:{primary:{50:'{emerald.50}',100:'{emerald.100}',200:'{emerald.200}',300:'{emerald.300}',400:'{emerald.400}',500:'{emerald.500}',600:'{emerald.600}',700:'{emerald.700}',800:'{emerald.800}',900:'{emerald.900}',950:'{emerald.950}'}}}),options:{darkModeSelector:false}}});
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { AppComponent } from './app.component';

bootstrapApplication(AppComponent, { providers: [provideHttpClient(),controls] })
  .catch((error: unknown) => console.error('Application startup failed', error));
