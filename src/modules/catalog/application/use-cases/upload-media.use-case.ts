import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { detectImageFormat } from '../../domain/image-format.js';
import { MediaAsset } from '../../domain/entities/media-asset.js';
import { InvalidMediaAssetError } from '../../domain/errors/invalid-media-asset.error.js';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '../ports/media-asset.repository.port.js';
import {
  MEDIA_URL_RESOLVER,
  type MediaUrlResolver,
} from '../ports/media-url.resolver.port.js';
import { STORAGE_PORT, type StoragePort } from '../ports/storage.port.js';
import { MediaAssetView } from '../results/catalog-views.js';

export interface UploadMediaCommand {
  buffer: Buffer;
}

@Injectable()
export class UploadMediaUseCase {
  constructor(
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly assets: MediaAssetRepository,
    @Inject(STORAGE_PORT) private readonly storage: StoragePort,
    @Inject(MEDIA_URL_RESOLVER)
    private readonly mediaUrls: MediaUrlResolver,
  ) {}

  async execute(command: UploadMediaCommand): Promise<MediaAssetView> {
    const format = detectImageFormat(command.buffer);
    if (!format) {
      throw new InvalidMediaAssetError();
    }
    const objectKey = `editor/${randomUUID()}${format.extension}`;
    await this.storage.put(objectKey, command.buffer, format.contentType);
    const asset = MediaAsset.create(objectKey, format.contentType);
    await this.assets.save(asset);
    return {
      id: asset.id,
      url: this.mediaUrls.resolve(
        asset.objectKey,
        `/api/v1/media/assets/${asset.id}`,
      ),
    };
  }
}
