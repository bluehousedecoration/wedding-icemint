import type { PhotoAlbum } from '../config/siteContent'
import { MediaSectionBrowser } from './MediaSectionBrowser'

export function PreweddingAlbumBrowser({ album }: { album: PhotoAlbum }) {
  return <MediaSectionBrowser album={album} sectionAlbum="prewedding" />
}