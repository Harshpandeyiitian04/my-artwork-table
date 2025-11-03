import type { ApiResponse } from "./types";

const BASE_URL = "https://api.artic.edu/api/v1/artworks";
const FIELDS =
  "id,title,place_of_origin,artist_display,inscriptions,date_start,date_end";

export const fetchArtworks = async (page: number = 1): Promise<ApiResponse> => {
  const url = `${BASE_URL}?page=${page}&limit=12&fields=${FIELDS}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `[API Error] Status: ${response.status}. Details: ${errorText}`
      );
      throw new Error(
        `Failed to fetch artworks. Server returned status: ${response.status}.`
      );
    }

    const data: ApiResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Critical Error during data fetching:", error);
    throw new Error(
      "A network error occurred while connecting to the Artworks API."
    );
  }
};
