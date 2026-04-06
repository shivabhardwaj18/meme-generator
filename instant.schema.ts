import { i } from "@instantdb/react";

const _schema = i.schema({
  entities: {
    $files: i.entity({
      path: i.string().unique().indexed(),
      url: i.string(),
    }),
    $users: i.entity({
      email: i.string().unique().indexed(),
    }),
    profiles: i.entity({
      displayName: i.string(),
      createdAt: i.date(),
    }),
    memes: i.entity({
      createdAt: i.date().indexed(),
      title: i.string().optional(),
    }),
    upvotes: i.entity({
      dedupeKey: i.string().unique().indexed(),
      createdAt: i.date(),
    }),
  },
  links: {
    profileUser: {
      forward: { on: "profiles", has: "one", label: "$user" },
      reverse: { on: "$users", has: "one", label: "profile" },
    },
    memeAuthor: {
      forward: { on: "memes", has: "one", label: "author" },
      reverse: { on: "profiles", has: "many", label: "memes" },
    },
    memeImage: {
      forward: { on: "memes", has: "one", label: "image" },
      reverse: { on: "$files", has: "one", label: "meme" },
    },
    upvoteMeme: {
      forward: { on: "upvotes", has: "one", label: "meme" },
      reverse: { on: "memes", has: "many", label: "upvotes" },
    },
    upvoteVoter: {
      forward: { on: "upvotes", has: "one", label: "voter" },
      reverse: { on: "profiles", has: "many", label: "upvotesGiven" },
    },
  },
});

type _AppSchema = typeof _schema;
type AppSchema = _AppSchema;
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
