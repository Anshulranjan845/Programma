import { prisma } from "../config/prisma.js";
import { getCache, setCache, invalidateCache } from "../config/cache.js";
import {
  NotFoundError,
  ForbiddenError,
  ConflictError,
  BadRequestError,
} from "../utils/error.js";

const TTL = {
  ALL_PLAYLISTS: 60 * 5, // 5 min
  SINGLE: 60 * 5, // 5 min
};

const Keys = {
  all: (userId) => `playlists:all:${userId}`,
  single: (playlistId) => `playlists:${playlistId}`,
};

export const getAllPlaylistsService = async (userId) => {
  const cacheKey = Keys.all(userId);

  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const playlists = await prisma.playlist.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      problems: {
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              difficulty: true,
              tags: true,
            },
          },
        },
      },
    },
  });

  await setCache(cacheKey, playlists, TTL.ALL_PLAYLISTS);
  return playlists;
};

export const getPlaylistByIdService = async (playlistId, userId) => {
  const cacheKey = Keys.single(playlistId);

  const cached = await getCache(cacheKey);
  if (cached) {
    if (cached.userId !== userId) throw new ForbiddenError();
    return cached;
  }

  const playlist = await prisma.playlist.findUnique({
    where: { id: playlistId },
    include: {
      problems: {
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              difficulty: true,
              tags: true,
              description: true,
            },
          },
        },
      },
    },
  });

  if (!playlist) throw new NotFoundError("Playlist not found.");
  if (playlist.userId !== userId) throw new ForbiddenError();

  await setCache(cacheKey, playlist, TTL.SINGLE);
  return playlist;
};

export const createPlaylistService = async (userId, { name, description }) => {
  if (!name) throw new BadRequestError("Playlist name is required.");

  // @@unique([name, userId]) — same user can't have two with same name
  const existing = await prisma.playlist.findUnique({
    where: { name_userId: { name, userId } },
  });
  if (existing) throw new ConflictError(`Playlist "${name}" already exists.`);

  const playlist = await prisma.playlist.create({
    data: { name, description, userId },
  });

  await invalidateCache(Keys.all(userId));
  return playlist;
};

export const deletePlaylistService = async (playlistId, userId) => {
  const playlist = await prisma.playlist.findUnique({
    where: { id: playlistId },
  });

  if (!playlist) throw new NotFoundError("Playlist not found.");
  if (playlist.userId !== userId) throw new ForbiddenError();

  await prisma.playlist.delete({ where: { id: playlistId } });
  await invalidateCache(Keys.single(playlistId), Keys.all(userId));
};

export const addProblemToPlaylistService = async (
  playlistId,
  problemId,
  userId,
) => {
  const playlist = await prisma.playlist.findUnique({
    where: { id: playlistId },
  });
  if (!playlist) throw new NotFoundError("Playlist not found.");
  if (playlist.userId !== userId) throw new ForbiddenError();

  const problem = await prisma.problem.findUnique({ where: { id: problemId } });
  if (!problem) throw new NotFoundError("Problem not found.");

  const alreadyAdded = await prisma.problemInPlaylist.findUnique({
    where: { playListId_problemId: { playListId: playlistId, problemId } },
  });
  if (alreadyAdded)
    throw new ConflictError("Problem is already in this playlist.");

  const entry = await prisma.problemInPlaylist.create({
    data: { playListId: playlistId, problemId },
    include: {
      problem: {
        select: { id: true, title: true, difficulty: true },
      },
    },
  });

  await invalidateCache(Keys.single(playlistId), Keys.all(userId));
  return entry;
};

export const removeProblemFromPlaylistService = async (
  playlistId,
  problemId,
  userId,
) => {
  const playlist = await prisma.playlist.findUnique({
    where: { id: playlistId },
  });
  if (!playlist) throw new NotFoundError("Playlist not found.");
  if (playlist.userId !== userId) throw new ForbiddenError();

  const entry = await prisma.problemInPlaylist.findUnique({
    where: { playListId_problemId: { playListId: playlistId, problemId } },
  });
  if (!entry) throw new NotFoundError("Problem not found in this playlist.");

  await prisma.problemInPlaylist.delete({
    where: { playListId_problemId: { playListId: playlistId, problemId } },
  });

  await invalidateCache(Keys.single(playlistId), Keys.all(userId));
};
