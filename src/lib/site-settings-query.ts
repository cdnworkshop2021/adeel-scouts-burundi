import { queryOptions } from '@tanstack/react-query';
import { getSiteSettings, getPrivateNavigation } from './site-settings.functions';

export const siteSettingsOptions = queryOptions({ queryKey: ['site-settings'], queryFn: () => getSiteSettings(), staleTime: 60_000 });
export const privateNavigationOptions = queryOptions({ queryKey: ['private-navigation'], queryFn: () => getPrivateNavigation(), staleTime: 30_000, retry: false });