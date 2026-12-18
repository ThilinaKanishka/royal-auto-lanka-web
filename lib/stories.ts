// Client-safe types for the "Happy customers" stories.
export const STORY_LANGS = ["en", "si", "ta"] as const;
export type StoryLang = (typeof STORY_LANGS)[number];

export type CustomerStory = {
  id: string;
  photo: string;
  firstName: string;
  town: string;
  vehicle: string;
  /** YYYY-MM-DD */
  deliveredOn: string;
  /** the customer's own words */
  review: string;
  reviewLang: StoryLang;
  rating: number;
  permission: boolean;
  published: boolean;
};

export const STORY_COLUMNS = "id, photo, first_name, town, vehicle, delivered_on, review, review_lang, rating, permission, published";

export type StoryRow = {
  id: string;
  photo: string;
  first_name: string;
  town: string;
  vehicle: string;
  delivered_on: string;
  review: string;
  review_lang: string;
  rating: number;
  permission: boolean;
  published: boolean;
};

export function rowToStory(r: StoryRow): CustomerStory {
  return {
    id: r.id,
    photo: r.photo,
    firstName: r.first_name,
    town: r.town,
    vehicle: r.vehicle,
    deliveredOn: r.delivered_on,
    review: r.review,
    reviewLang: (STORY_LANGS as readonly string[]).includes(r.review_lang) ? (r.review_lang as StoryLang) : "en",
    rating: r.rating,
    permission: r.permission,
    published: r.published,
  };
}
