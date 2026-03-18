import {
  getAllPlaylistsService,
  getPlaylistByIdService,
  createPlaylistService,
  deletePlaylistService,
  addProblemToPlaylistService,
  removeProblemFromPlaylistService,
} from "../services/playlist.service.js";

import { asyncHandler } from "../utils/asynchandler.js";
import { BadRequestError } from "../utils/error.js";

export const getPlayAllListDetails = asyncHandler(async (req, res) => {
  const playlists = await getAllPlaylistsService(req.user.id);

  res.status(200).json({
    success: true,
    message: "Playlists fetched successfully.",
    count: playlists.length,
    playlists,
  });
});

export const getPlayListDetails = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  const playlist = await getPlaylistByIdService(playlistId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Playlist fetched successfully.",
    playlist,
  });
});

export const createPlayList = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name?.trim()) {
    throw new BadRequestError("Playlist name is required.");
  }

  const playlist = await createPlaylistService(req.user.id, {
    name,
    description,
  });

  res.status(201).json({
    success: true,
    message: "Playlist created successfully.",
    playlist,
  });
});

export const deletePlayList = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  await deletePlaylistService(playlistId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Playlist deleted successfully.",
  });
});

export const addProblemToPlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { problemId } = req.body;

  if (!problemId) {
    throw new BadRequestError("problemId is required.");
  }

  const entry = await addProblemToPlaylistService(
    playlistId,
    problemId,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    message: "Problem added successfully.",
    entry,
  });
});

export const removeProblemFromPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, problemId } = req.params;

  if (!problemId) {
    throw new BadRequestError("problemId is required.");
  }

  await removeProblemFromPlaylistService(playlistId, problemId, req.user.id);

  res.status(200).json({
    success: true,
    message: "Problem removed successfully.",
  });
});
