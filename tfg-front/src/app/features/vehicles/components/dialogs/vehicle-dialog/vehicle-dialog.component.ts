import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { WorkOrdersService } from '../../../../work-orders/services/work-orders.service';
import { ClientOption, CreateVehicleDto } from '../../../../work-orders/models/work-order.model';
import { ClientsService } from '../../../../clients/services/clients.service';
import { ClientDialogComponent } from '../../../../clients/components/dialogs/client-dialog/client-dialog.component';
import { Client } from '../../../../clients/models/client.model';
import { VEHICLE_BRANDS } from '../../../models/vehicle-brand.enum';
import { VEHICLE_MODELS } from '../../../models/vehicle-model.enum';
import { VehicleDialogData } from '../../../models/vehicle.model';

@Component({
  selector: 'app-vehicle-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './vehicle-dialog.component.html',
  styleUrl: './vehicle-dialog.component.scss',
})
export class VehicleDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(WorkOrdersService);
  private clientsService = inject(ClientsService);
  private dialog = inject(MatDialog);
  private dialogRef = inject(MatDialogRef<VehicleDialogComponent>);
  private dialogData = inject<VehicleDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  allClients = signal<ClientOption[]>([]);
  isLoadingClients = signal(false);
  isSaving = signal(false);

  showClientDropdown = signal(false);
  clientSearchTerm = signal('');
  selectedClient = signal<ClientOption | null>(null);

  filteredClients = computed(() => {
    const term = this.clientSearchTerm().toLowerCase().trim();
    const all = this.allClients();
    if (!term) return all;
    return all.filter(c =>
      c.fullName.toLowerCase().includes(term) || c.phone.includes(term)
    );
  });

  readonly allBrands = VEHICLE_BRANDS;
  showBrandDropdown = signal(false);
  brandSearchTerm = signal('');
  selectedBrand = signal<string | null>(null);
  brandHighlightedIndex = signal(-1);

  filteredBrands = computed(() => {
    const term = this.brandSearchTerm().toLowerCase().trim();
    if (!term) return this.allBrands;
    return this.allBrands.filter(b => b.toLowerCase().includes(term));
  });

  readonly allModels = VEHICLE_MODELS;
  showModelDropdown = signal(false);
  modelSearchTerm = signal('');
  selectedModel = signal<string | null>(null);
  modelHighlightedIndex = signal(-1);

  filteredModels = computed(() => {
    const term = this.modelSearchTerm().toLowerCase().trim();
    if (!term) return this.allModels;
    return this.allModels.filter(m => m.toLowerCase().includes(term));
  });

  form = this.fb.group({
    plate: ['', [Validators.required]],
    brand: ['', [Validators.required]],
    model: ['', [Validators.required]],
    year: [new Date().getFullYear(), [Validators.required, Validators.min(1950), Validators.max(new Date().getFullYear())]],
    color: [''],
    vin: [''],
    existingClientId: ['', [Validators.required]],
  });

  ngOnInit() {
    this.isLoadingClients.set(true);
    this.clientsService.getClients({ limit: 100 }).subscribe({
      next: (resp) => {
        const clients = resp.data;
        const options: ClientOption[] = clients.map(c => ({
          id: c.id,
          fullName: c.nombre_completo,
          phone: c.telefono,
          email: c.correo,
        }));
        this.allClients.set(options);
        this.isLoadingClients.set(false);

        const preId = this.dialogData?.preselectedClientId;
        if (preId) {
          const found = options.find(c => c.id === preId);
          if (found) this.selectClient(found);
        }
      },
      error: () => this.isLoadingClients.set(false),
    });
  }

  selectClient(client: ClientOption) {
    this.selectedClient.set(client);
    this.form.patchValue({ existingClientId: client.id });
    this.showClientDropdown.set(false);
    this.clientSearchTerm.set('');
  }

  onClientSearchInput(event: Event) {
    this.clientSearchTerm.set((event.target as HTMLInputElement).value);
  }

  toggleClientDropdown() {
    this.showClientDropdown.update(v => !v);
    if (this.showClientDropdown()) {
      setTimeout(() => document.getElementById('client-search-input')?.focus(), 50);
    }
  }

  closeClientDropdownDelayed() {
    setTimeout(() => this.showClientDropdown.set(false), 150);
  }

  openNewClientDialog() {
    this.showClientDropdown.set(false);
    this.dialog.open(ClientDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
    }).afterClosed().subscribe((created: Client | undefined) => {
      if (!created) return;
      const newOption: ClientOption = {
        id: created.id,
        fullName: created.nombre_completo,
        phone: created.telefono,
        email: created.correo,
      };
      this.allClients.update(list => [newOption, ...list]);
      this.selectClient(newOption);
    });
  }

  onBrandFocus(input: HTMLInputElement) {
    input.value = '';
    this.brandSearchTerm.set('');
    this.brandHighlightedIndex.set(-1);
    this.showBrandDropdown.set(true);
  }

  onBrandInput(event: Event) {
    this.brandSearchTerm.set((event.target as HTMLInputElement).value);
    this.brandHighlightedIndex.set(-1);
    this.showBrandDropdown.set(true);
  }

  onBrandKeydown(event: KeyboardEvent, input: HTMLInputElement) {
    const items = this.filteredBrands();
    if (!this.showBrandDropdown()) {
      if (event.key === 'ArrowDown') { event.preventDefault(); this.onBrandFocus(input); }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.brandHighlightedIndex.update(i => Math.min(i + 1, items.length - 1));
        this.scrollIntoView('vd-brand-opts', this.brandHighlightedIndex());
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.brandHighlightedIndex.update(i => Math.max(i - 1, 0));
        this.scrollIntoView('vd-brand-opts', this.brandHighlightedIndex());
        break;
      case 'Enter':
        event.preventDefault();
        const bi = this.brandHighlightedIndex();
        if (bi >= 0 && bi < items.length) this.selectBrand(items[bi], input);
        break;
      case 'Escape':
        event.preventDefault();
        this.showBrandDropdown.set(false);
        this.brandHighlightedIndex.set(-1);
        input.value = this.selectedBrand() ?? '';
        input.blur();
        break;
    }
  }

  onBrandBlur(input: HTMLInputElement) {
    setTimeout(() => {
      this.showBrandDropdown.set(false);
      this.brandHighlightedIndex.set(-1);
      this.brandSearchTerm.set('');
      input.value = this.selectedBrand() ?? '';
    }, 150);
  }

  selectBrand(brand: string, input: HTMLInputElement) {
    this.selectedBrand.set(brand);
    this.form.patchValue({ brand });
    this.showBrandDropdown.set(false);
    this.brandHighlightedIndex.set(-1);
    this.brandSearchTerm.set('');
    input.value = brand;
  }

  toggleBrandDropdown(input: HTMLInputElement) {
    if (this.showBrandDropdown()) {
      input.blur();
    } else {
      input.value = '';
      this.brandSearchTerm.set('');
      this.brandHighlightedIndex.set(-1);
      this.showBrandDropdown.set(true);
      setTimeout(() => input.focus(), 0);
    }
  }

  onModelFocus(input: HTMLInputElement) {
    input.value = '';
    this.modelSearchTerm.set('');
    this.modelHighlightedIndex.set(-1);
    this.showModelDropdown.set(true);
  }

  onModelInput(event: Event) {
    this.modelSearchTerm.set((event.target as HTMLInputElement).value);
    this.modelHighlightedIndex.set(-1);
    this.showModelDropdown.set(true);
  }

  onModelKeydown(event: KeyboardEvent, input: HTMLInputElement) {
    const items = this.filteredModels();
    if (!this.showModelDropdown()) {
      if (event.key === 'ArrowDown') { event.preventDefault(); this.onModelFocus(input); }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.modelHighlightedIndex.update(i => Math.min(i + 1, items.length - 1));
        this.scrollIntoView('vd-model-opts', this.modelHighlightedIndex());
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.modelHighlightedIndex.update(i => Math.max(i - 1, 0));
        this.scrollIntoView('vd-model-opts', this.modelHighlightedIndex());
        break;
      case 'Enter':
        event.preventDefault();
        const mi = this.modelHighlightedIndex();
        if (mi >= 0 && mi < items.length) this.selectModel(items[mi], input);
        break;
      case 'Escape':
        event.preventDefault();
        this.showModelDropdown.set(false);
        this.modelHighlightedIndex.set(-1);
        input.value = this.selectedModel() ?? '';
        input.blur();
        break;
    }
  }

  onModelBlur(input: HTMLInputElement) {
    setTimeout(() => {
      this.showModelDropdown.set(false);
      this.modelHighlightedIndex.set(-1);
      this.modelSearchTerm.set('');
      input.value = this.selectedModel() ?? '';
    }, 150);
  }

  selectModel(model: string, input: HTMLInputElement) {
    this.selectedModel.set(model);
    this.form.patchValue({ model });
    this.showModelDropdown.set(false);
    this.modelHighlightedIndex.set(-1);
    this.modelSearchTerm.set('');
    input.value = model;
  }

  toggleModelDropdown(input: HTMLInputElement) {
    if (this.showModelDropdown()) {
      input.blur();
    } else {
      input.value = '';
      this.modelSearchTerm.set('');
      this.modelHighlightedIndex.set(-1);
      this.showModelDropdown.set(true);
      setTimeout(() => input.focus(), 0);
    }
  }

  private scrollIntoView(containerId: string, index: number) {
    setTimeout(() => {
      const container = document.getElementById(containerId);
      container?.querySelectorAll('button')[index]?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  save() {
    if (this.form.invalid) return;
    this.isSaving.set(true);

    const val = this.form.getRawValue();
    const payload: CreateVehicleDto = {
      patente: val.plate?.toUpperCase().replace(/\s/g, '') || '',
      marca: val.brand?.toUpperCase() || '',
      modelo: val.model?.toUpperCase() || '',
      anio: val.year ?? undefined,
      color: val.color?.trim() || undefined,
      numero_chasis: val.vin?.toUpperCase() || undefined,
      cliente_id: val.existingClientId || undefined,
    };

    this.service.createVehicle(payload).subscribe({
      next: (newVehicle) => this.dialogRef.close(newVehicle),
      error: () => {
        alert('Error al crear el vehículo.');
        this.isSaving.set(false);
      },
    });
  }

  close() {
    this.dialogRef.close();
  }
}
