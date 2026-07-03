import { Controller, Get, Param } from '@nestjs/common';
import { WorkOrdersService } from '../application/services/work-orders.service';

@Controller('tracking')
export class ClientTrackingController {
  constructor(private readonly workOrdersService: WorkOrdersService) {}

  @Get(':id')
  getTracking(@Param('id') id: string) {
    return this.workOrdersService.getPublicTracking(id);
  }
}
