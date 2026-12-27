// The study notes, read when the site is built. Import this from server components only,
// so that all ten books are never sent to the browser.
import ai from "@/content/theory/ai-and-data-analytics.json";
import networks from "@/content/theory/computer-networks.json";
import security from "@/content/theory/cyber-security.json";
import dsa from "@/content/theory/data-structures-and-algorithms.json";
import databases from "@/content/theory/databases.json";
import os from "@/content/theory/operating-systems.json";
import problemSolving from "@/content/theory/problem-solving.json";
import programming from "@/content/theory/programming.json";
import software from "@/content/theory/software-engineering.json";
import web from "@/content/theory/web-development.json";
import type { TheoryBook } from "@/lib/types";

export const BOOKS = [
  networks,
  programming,
  dsa,
  os,
  software,
  web,
  ai,
  security,
  databases,
  problemSolving,
] as TheoryBook[];

export const getBook = (slug: string) => BOOKS.find((book) => book.slug === slug);

/** The key under which reading progress and quiz scores are saved. */
export const theoryId = (book: string, page: string) => `${book}/${page}`;
