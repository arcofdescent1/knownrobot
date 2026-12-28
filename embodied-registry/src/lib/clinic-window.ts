export function acceptsClinic(clinic:{status:string;starts_at:string;host_confirmed:boolean;capacity:number;clinic_submissions:{count:number}[]}, now=Date.now()) {
  return clinic.host_confirmed === true && clinic.status==="open" &&
    Date.parse(clinic.starts_at)>now && (clinic.clinic_submissions?.[0]?.count ?? 0)<clinic.capacity;
}

export function clinicHasStarted(start:string,now=Date.now()){return Date.parse(start)<=now;}
