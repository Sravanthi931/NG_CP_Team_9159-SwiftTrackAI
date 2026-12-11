package com.swifttrack.controller;

import com.swifttrack.service.SwiftTrackService;
import com.swifttrack.entity.User;
import com.swifttrack.entity.Parcel;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.DefaultCsrfToken;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.List;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.model;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@WebMvcTest(WebController.class)
@AutoConfigureMockMvc(addFilters = false)
class BookingPageTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SwiftTrackService service;

    @Test
    void bookingPageRendersForNewShipment() throws Exception {
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");
        User sender = new User("Sender", "sender@example.com", "1234567890", "password", User.Role.SENDER);
        when(service.user("sender@example.com")).thenReturn(sender);
        mockMvc.perform(get("/booking").principal(new UsernamePasswordAuthenticationToken(
                        "sender@example.com", "", List.of()))
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("booking"))
                .andExpect(model().attributeExists("parcel"))
                .andExpect(content().string(containsString("Book with confidence.")));
    }

    @Test
    void databaseFailureDuringBookingReturnsAnActionablePageInsteadOfWhitelabel() throws Exception {
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");
        User sender = new User("Sender", "sender@example.com", "1234567890", "password", User.Role.SENDER);
        when(service.user("sender@example.com")).thenReturn(sender);
        when(service.book(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(sender)))
                .thenThrow(new DataAccessResourceFailureException("database unavailable"));

        mockMvc.perform(post("/booking")
                        .principal(new UsernamePasswordAuthenticationToken("sender@example.com", "", List.of()))
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf)
                        .param("senderName", "Sender")
                        .param("senderPhone", "1234567890")
                        .param("senderAddress", "1 Sender Road")
                        .param("receiverName", "Receiver")
                        .param("receiverPhone", "0987654321")
                        .param("receiverEmail", "receiver@example.com")
                        .param("receiverAddress", "2 Receiver Road")
                        .param("description", "A parcel")
                        .param("weight", "1.5")
                        .param("category", "PARCEL")
                        .param("deliveryType", "STANDARD")
                        .param("paymentType", "PREPAID"))
                .andExpect(status().isOk())
                .andExpect(view().name("booking"))
                .andExpect(content().string(containsString("Booking could not be saved due to a database error.")));
    }

    @Test
    void successfulBookingRedirectsToPreventResubmittingTheSameOrder() throws Exception {
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");
        User sender = new User("Sender", "sender@example.com", "1234567890", "password", User.Role.SENDER);
        Parcel booked = new Parcel();
        booked.setTrackingNumber("ST-12345678");
        when(service.user("sender@example.com")).thenReturn(sender);
        when(service.book(any(Parcel.class), eq(sender))).thenReturn(booked);

        mockMvc.perform(post("/booking")
                        .principal(new UsernamePasswordAuthenticationToken("sender@example.com", "", List.of()))
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf)
                        .param("senderName", "Sender")
                        .param("senderPhone", "1234567890")
                        .param("senderAddress", "1 Sender Road")
                        .param("receiverName", "Receiver")
                        .param("receiverPhone", "0987654321")
                        .param("receiverEmail", "receiver@example.com")
                        .param("receiverAddress", "2 Receiver Road")
                        .param("description", "A parcel")
                        .param("weight", "1.5")
                        .param("category", "PARCEL")
                        .param("deliveryType", "STANDARD")
                        .param("paymentType", "PREPAID"))
                .andExpect(status().is3xxRedirection())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl("/booking"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.flash()
                        .attribute("bookedTrackingNumber", "ST-12345678"));
    }
}
