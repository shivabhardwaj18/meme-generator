import type { InstantRules } from "@instantdb/react";

/**
 * Push with: npx instant-cli@latest push perms
 * Adjust attrs.allow when your schema is stable.
 */
const rules = {
  attrs: {
    allow: {
      $default: "false",
      create: "true",
    },
  },
  $files: {
    allow: {
      view: "true",
      create: "auth.id != null && data.path.startsWith(auth.id + '/')",
      delete: "auth.id != null && data.path.startsWith(auth.id + '/')",
      update: "auth.id != null && data.path.startsWith(auth.id + '/')",
    },
  },
  profiles: {
    allow: {
      view: "true",
      create: "auth.id != null && auth.id in data.ref('$user.id')",
      update: "auth.id != null && auth.id in data.ref('$user.id')",
      delete: "false",
    },
  },
  memes: {
    allow: {
      view: "true",
      create: "auth.id != null && auth.id in data.ref('author.$user.id')",
      update: "auth.id != null && auth.id in data.ref('author.$user.id')",
      delete: "auth.id != null && auth.id in data.ref('author.$user.id')",
    },
  },
  upvotes: {
    allow: {
      view: "true",
      create: "auth.id != null && auth.id in data.ref('voter.$user.id')",
      delete: "auth.id != null && auth.id in data.ref('voter.$user.id')",
      update: "false",
    },
  },
} satisfies InstantRules;

export default rules;
