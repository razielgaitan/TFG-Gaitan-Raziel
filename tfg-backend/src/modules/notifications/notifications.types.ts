export interface WhatsappJobData {
  to: string;
  clientName: string;
  vehicleName: string;
  stageName: string;
  trackingUrl: string;
  workshopName: string;
}

export interface AppointmentReminderJobData {
  to: string;
  clientName: string;
  vehicleName: string;
  appointmentDate: string;
  workshopName: string;
  workshopAddress: string;
}
