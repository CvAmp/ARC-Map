import { supabase } from './supabase';

const MAPS_BUCKET = 'game-maps';

export const storageService = {
  async uploadSVG(file: File, path: string) {
    const { data, error } = await supabase.storage
      .from(MAPS_BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;
    return data;
  },

  async getSVGUrl(path: string) {
    const { data } = supabase.storage
      .from(MAPS_BUCKET)
      .getPublicUrl(path);

    return data.publicUrl;
  },

  async downloadSVG(path: string) {
    const { data, error } = await supabase.storage
      .from(MAPS_BUCKET)
      .download(path);

    if (error) throw error;
    return data;
  },

  async deleteSVG(path: string) {
    const { error } = await supabase.storage
      .from(MAPS_BUCKET)
      .remove([path]);

    if (error) throw error;
  },

  async listMapFiles(mapSlug: string) {
    const { data, error } = await supabase.storage
      .from(MAPS_BUCKET)
      .list(mapSlug);

    if (error) throw error;
    return data;
  }
};
