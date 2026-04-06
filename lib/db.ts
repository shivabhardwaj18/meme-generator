import { init } from "@instantdb/react";
import schema from "@/instant.schema";

const appId = process.env.NEXT_PUBLIC_INSTANT_APP_ID;

if (!appId) {
  console.warn(
    "NEXT_PUBLIC_INSTANT_APP_ID is not set. Add it to .env.local for InstantDB."
  );
}

export const db = init({ appId: appId ?? "", schema });
