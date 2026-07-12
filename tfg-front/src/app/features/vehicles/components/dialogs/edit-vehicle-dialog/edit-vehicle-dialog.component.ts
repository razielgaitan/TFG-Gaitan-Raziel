import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog, MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { ClientOption, Vehicle } from '../../../models/vehicle.model';
import { VehiclesService } from '../../../services/vehicles.service';
import { ClientsService } from '../../../../clients/services/clients.service';
import { ClientDialogComponent } from '../../../../clients/components/dialogs/client-dialog/client-dialog.component';
import { Client } from '../../../../clients/models/client.model';
import { VEHICLE_BRANDS } from '../../../models/vehicle-brand.enum';
import { VEHICLE_MODELS } from '../../../models/vehicle-model.enum';

@Component({
  selector: 'app-edit-vehicle-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './edit-vehicle-dialog.component.html',
  styleUrl: './edit-vehicle-dialog.component.scss',
})
export class EditVehicleDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(VehiclesService);
  private clientsService = inject(ClientsService);
  private dialog = inject(MatDialog);
  private dialogRef = inject(MatDialogRef<EditVehicleDialogComponent>);
  private notify = inject(SnackbarService);
  public data = inject<Vehicle>(MAT_DIALOG_DATA);

  isSaving = signal(false);
  currentYear = new Date().getFullYear();

  allClients = signal<ClientOption[]>([]);
  isLoadingClients = signal(false);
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
    plate: [this.data.patente, [Validators.required]],
    brand: [this.data.marca, [Validators.required]],
    model: [this.data.modelo, [Validators.required]],
    year: [this.data.anio, [Validators.required, Validators.min(1950), Validators.max(this.currentYear)]],
    color: [this.data.color ?? ''],
    vin: [this.data.numero_chasis ?? ''],
    clientId: [this.data.cliente?.id ?? '', [Validators.required]],
  });

  ngOnInit() {
    if (this.data.marca) this.selectedBrand.set(this.data.marca);
    if (this.data.modelo) this.selectedModel.set(this.data.modelo);

    this.isLoadingClients.set(true);
    this.clientsService.getClients({ limit: 100 }).subscribe({
      next: (resp) => {
        const clients = resp.data;
        const options = clients.map(c => ({
          id: c.id,
          fullName: c.nombre_completo,
          phone: c.telefono,
        }));
        this.allClients.set(options);
        this.isLoadingClients.set(false);

        const current = options.find(c => c.id === this.data.cliente?.id);
        if (current) this.selectedClient.set(current);
      },
      error: () => this.isLoadingClients.set(false),
    });
  }

  selectClient(client: ClientOption) {
    this.selectedClient.set(client);
    this.form.patchValue({ clientId: client.id });
    this.showClientDropdown.set(false);
    this.clientSearchTerm.set('');
  }

  onClientSearchInput(event: Event) {
    this.clientSearchTerm.set((event.target as HTMLInputElement).value);
  }

  toggleClientDropdown() {
    this.showClientDropdown.update(v => !v);
    if (this.showClientDropdown()) {
      setTimeout(() => document.getElementById('edit-client-search-input')?.focus(), 50);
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
        this.scrollIntoView('ed-brand-opts', this.brandHighlightedIndex());
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.brandHighlightedIndex.update(i => Math.max(i - 1, 0));
        this.scrollIntoView('ed-brand-opts', this.brandHighlightedIndex());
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
        this.scrollIntoView('ed-model-opts', this.modelHighlightedIndex());
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.modelHighlightedIndex.update(i => Math.max(i - 1, 0));
        this.scrollIntoView('ed-model-opts', this.modelHighlightedIndex());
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
    const payload = {
      patente: val.plate?.toUpperCase().replace(/\s/g, '') || undefined,
      marca: val.brand?.toUpperCase() || undefined,
      modelo: val.model?.toUpperCase() || undefined,
      anio: val.year ?? undefined,
      color: val.color || undefined,
      numero_chasis: val.vin || undefined,
      cliente_id: val.clientId || undefined,
    };

    this.service.update(this.data.id, payload).subscribe({
      next: (updated) => {
        this.notify.success('Vehículo actualizado');
        this.dialogRef.close(updated);
      },
      error: (err) => {
        const msg = err.error?.message || 'Error al actualizar el vehículo.';
        this.notify.error(Array.isArray(msg) ? msg.join(' ') : msg);
        this.isSaving.set(false);
      },
    });
  }

  close() {
    this.dialogRef.close();
  }
}
