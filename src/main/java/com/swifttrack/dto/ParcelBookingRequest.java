package com.swifttrack.dto;

import com.swifttrack.entity.Parcel;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class ParcelBookingRequest {
    @NotBlank
    @Size(max = 255)
    private String senderName;
    @NotBlank
    @Size(max = 50)
    private String senderPhone;
    @NotBlank
    @Size(max = 500)
    private String senderAddress;
    @Size(max = 100)
    private String senderCity;
    @Size(max = 30)
    private String senderPostalCode;
    @NotBlank
    @Size(max = 255)
    private String receiverName;
    @NotBlank
    @Size(max = 50)
    private String receiverPhone;
    @NotBlank
    @Email
    @Size(max = 255)
    private String receiverEmail;
    @NotBlank
    @Size(max = 500)
    private String receiverAddress;
    @Size(max = 100)
    private String receiverCity;
    @Size(max = 30)
    private String receiverPostalCode;
    @NotBlank
    @Size(max = 500)
    private String description;
    @Positive
    private double weight;
    @NotBlank
    @Size(max = 50)
    private String category;
    @NotNull
    private Parcel.DeliveryType deliveryType = Parcel.DeliveryType.STANDARD;
    @NotNull
    private Parcel.PaymentType paymentType = Parcel.PaymentType.PREPAID;

    public Parcel toParcel() {
        Parcel parcel = new Parcel();
        parcel.setSenderName(senderName.trim());
        parcel.setSenderPhone(senderPhone.trim());
        parcel.setSenderAddress(senderAddress.trim());
        parcel.setSenderCity(senderCity);
        parcel.setSenderPostalCode(senderPostalCode);
        parcel.setReceiverName(receiverName.trim());
        parcel.setReceiverPhone(receiverPhone.trim());
        parcel.setReceiverEmail(receiverEmail.trim());
        parcel.setReceiverAddress(receiverAddress.trim());
        parcel.setReceiverCity(receiverCity);
        parcel.setReceiverPostalCode(receiverPostalCode);
        parcel.setDescription(description.trim());
        parcel.setWeight(weight);
        parcel.setCategory(category.trim());
        parcel.setDeliveryType(deliveryType);
        parcel.setPaymentType(paymentType);
        return parcel;
    }

    public String getSenderName() { return senderName; }
    public void setSenderName(String value) { senderName = value; }
    public String getSenderPhone() { return senderPhone; }
    public void setSenderPhone(String value) { senderPhone = value; }
    public String getSenderAddress() { return senderAddress; }
    public void setSenderAddress(String value) { senderAddress = value; }
    public String getSenderCity() { return senderCity; }
    public void setSenderCity(String value) { senderCity = value; }
    public String getSenderPostalCode() { return senderPostalCode; }
    public void setSenderPostalCode(String value) { senderPostalCode = value; }
    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String value) { receiverName = value; }
    public String getReceiverPhone() { return receiverPhone; }
    public void setReceiverPhone(String value) { receiverPhone = value; }
    public String getReceiverEmail() { return receiverEmail; }
    public void setReceiverEmail(String value) { receiverEmail = value; }
    public String getReceiverAddress() { return receiverAddress; }
    public void setReceiverAddress(String value) { receiverAddress = value; }
    public String getReceiverCity() { return receiverCity; }
    public void setReceiverCity(String value) { receiverCity = value; }
    public String getReceiverPostalCode() { return receiverPostalCode; }
    public void setReceiverPostalCode(String value) { receiverPostalCode = value; }
    public String getDescription() { return description; }
    public void setDescription(String value) { description = value; }
    public double getWeight() { return weight; }
    public void setWeight(double value) { weight = value; }
    public String getCategory() { return category; }
    public void setCategory(String value) { category = value; }
    public Parcel.DeliveryType getDeliveryType() { return deliveryType; }
    public void setDeliveryType(Parcel.DeliveryType value) { deliveryType = value; }
    public Parcel.PaymentType getPaymentType() { return paymentType; }
    public void setPaymentType(Parcel.PaymentType value) { paymentType = value; }
}
