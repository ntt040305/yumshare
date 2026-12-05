import { Module } from '@nestjs/common';
import { StorageService } from './services/storage.service';
import { TimezoneService } from './services/timezone.service';
import { ImageCompressionService } from './services/image-compression.service';
import { OptimizedQueryService } from './services/optimized-query.service';
import { EgressMonitorService } from './services/egress-monitor.service';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { CompressionMiddleware } from './middleware/compression.middleware';

@Module({
  providers: [
    StorageService, 
    TimezoneService, 
    ImageCompressionService,
    OptimizedQueryService,
    EgressMonitorService,
    RateLimitGuard,
    CompressionMiddleware
  ],
  exports: [
    StorageService, 
    TimezoneService, 
    ImageCompressionService,
    OptimizedQueryService,
    EgressMonitorService,
    RateLimitGuard,
    CompressionMiddleware
  ],
})
export class CommonModule {}
