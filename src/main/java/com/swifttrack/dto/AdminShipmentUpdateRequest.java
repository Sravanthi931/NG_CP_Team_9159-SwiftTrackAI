package com.swifttrack.dto;

import com.swifttrack.entity.Parcel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public class AdminShipmentUpdateRequest {
    @NotNull
    private Parcel.Status status;
    @NotBlank
    @Size(max = 255)
    private String location;
    private LocalDate expectedDelivery;
    private LocalTime estimatedDeliveryStart;
    private LocalTime estimatedDeliveryEnd;
    @Size(max = 1000)
    private String delayReason;
    @Size(max = 1000)
    private String remarks;

    public Parcel.Status getStatus() { return status; }
    public void setStatus(Parcel.Status value) { status = value; }
    public String getLocation() { return location; }
    public void setLocation(String value) { location = value; }
    public LocalDate getExpectedDelivery() { return expectedDelivery; }
    public void setExpectedDelivery(LocalDate value) { expectedDelivery = value; }
    public LocalTime getEstimatedDeliveryStart() { return estimatedDeliveryStart; }
    public void setEstimatedDeliveryStart(LocalTime value) { estimatedDeliveryStart = value; }
    public LocalTime getEstimatedDeliveryEnd() { return estimatedDeliveryEnd; }
    public void setEstimatedDeliveryEnd(LocalTime value) { estimatedDeliveryEnd = value; }
    public String getDelayReason() { return delayReason; }
    public void setDelayReason(String value) { delayReason = value; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String value) { remarks = value; }
}
