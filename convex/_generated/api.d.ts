/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as adminAuth from "../adminAuth.js";
import type * as articles from "../articles.js";
import type * as http from "../http.js";
import type * as maintenance from "../maintenance.js";
import type * as placements from "../placements.js";
import type * as sponsors from "../sponsors.js";
import type * as storageUrl from "../storageUrl.js";
import type * as teamMembers from "../teamMembers.js";
import type * as teamNames from "../teamNames.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  adminAuth: typeof adminAuth;
  articles: typeof articles;
  http: typeof http;
  maintenance: typeof maintenance;
  placements: typeof placements;
  sponsors: typeof sponsors;
  storageUrl: typeof storageUrl;
  teamMembers: typeof teamMembers;
  teamNames: typeof teamNames;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
