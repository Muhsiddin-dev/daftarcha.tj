"use client";

import useSWR from "swr";
import { fetcher } from "./api-client";
import type { Me } from "./types";

export function useMe() {
  return useSWR<Me>("auth/me", fetcher, { revalidateOnFocus: false });
}
