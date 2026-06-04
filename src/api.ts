import axios from 'axios';

let API_BASE_URL = 'http://localhost:3000/api';

// You can create a function to change this if needed in Settings
export const setApiBaseUrl = (url: string) => {
  API_BASE_URL = url.replace(/\/$/, '');
};

export const getApiBaseUrl = () => API_BASE_URL;

const api = axios.create();

api.interceptors.request.use((config) => {
  config.baseURL = API_BASE_URL;
  return config;
});

export interface MangaItem {
  title: string;
  thumb: string;
  endpoint: string;
  type?: string;
  upload_on?: string;
  chapter?: string;
}

export interface DetailManga {
  title: string;
  thumb: string;
  status: string;
  type: string;
  author: string;
  synopsis: string;
  genre_list: { genre_name: string; genre_endpoint: string }[];
  chapter: { chapter_title: string; chapter_endpoint: string; chapter_date: string }[];
}

export interface ChapterDetail {
  title: string;
  chapter_image: { chapter_image_link: string; image_number: number }[];
}

export const getPopularManga = async (page = 1) => {
  const startPage = (page - 1) * 3 + 1;
  const promises = [0, 1, 2].map(i => api.get(`/manga/popular/${startPage + i}`));
  const responses = await Promise.all(promises);
  let list: MangaItem[] = [];
  responses.forEach(r => { if (r.data.manga_list) list = list.concat(r.data.manga_list); });
  return list;
};

export const getLatestManga = async (page = 1) => {
  const startPage = (page - 1) * 3 + 1;
  const promises = [0, 1, 2].map(i => api.get(`/manga/page/${startPage + i}`));
  const responses = await Promise.all(promises);
  let list: MangaItem[] = [];
  responses.forEach(r => { if (r.data.manga_list) list = list.concat(r.data.manga_list); });
  return list;
};

export const searchManga = async (query: string) => {
  const { data } = await api.get(`/search/?q=${encodeURIComponent(query)}`);
  return data.manga_list || [];
};

export const getTypedManga = async (type: 'manhwa' | 'manhua' | 'japanese', page = 1) => {
  const startPage = (page - 1) * 3 + 1;
  const promises = [0, 1, 2].map(i => api.get(`/${type}/page/${startPage + i}`));
  const responses = await Promise.all(promises);
  let list: MangaItem[] = [];
  responses.forEach(r => { if (r.data.manga_list) list = list.concat(r.data.manga_list); });
  return list;
};

export const getGenreList = async () => {
  const { data } = await api.get(`/genres`);
  return data.list_genre as { genre_name: string; endpoint: string }[];
};

export const getMangaByGenre = async (slug: string, page = 1) => {
  const startPage = (page - 1) * 3 + 1;
  const promises = [0, 1, 2].map(i => api.get(`/genres/${slug}/${startPage + i}`));
  const responses = await Promise.all(promises);
  let list: MangaItem[] = [];
  responses.forEach(r => { if (r.data.manga_list) list = list.concat(r.data.manga_list); });
  return list;
};

export const getMangaDetail = async (endpoint: string) => {
  const { data } = await api.get(`/manga/detail/${endpoint}`);
  return data as DetailManga;
};

export const getChapterDetail = async (endpoint: string) => {
  const { data } = await api.get(`/chapter/${endpoint}`);
  return data as ChapterDetail;
};
