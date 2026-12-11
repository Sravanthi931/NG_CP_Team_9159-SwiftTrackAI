package com.swifttrack.controller;

import com.swifttrack.entity.Parcel;
import com.swifttrack.service.SwiftTrackService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.DefaultCsrfToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@WebMvcTest(WebController.class)
@AutoConfigureMockMvc(addFilters = false)
class TrackingPageTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SwiftTrackService service;

    @Test
    void deliveryInformationShowsSenderAndReceiverPhoneNumbers() throws Exception {
        Parcel parcel = new Parcel();
        parcel.setTrackingNumber("ST-12345678");
        parcel.setSenderName("Sender");
        parcel.setSenderPhone("+1 555 0100");
        parcel.setSenderCity("Hyderabad");
        parcel.setReceiverName("Receiver");
        parcel.setReceiverPhone("+1 555 0199");
        parcel.setReceiverCity("Bengaluru");
        parcel.setRouteCheckpoints(List.of(
                "Jadcherla", "Kurnool", "Gooty", "Anantapur", "Penukonda", "Chikkaballapur"));
        parcel.setCurrentLocation("Anantapur");
        when(service.track("ST-12345678")).thenReturn(parcel);
        when(service.events(parcel)).thenReturn(List.of());
        when(service.risk(parcel)).thenReturn("LOW RISK");
        when(service.routeCheckpoints(parcel)).thenReturn(parcel.getRouteCheckpoints());
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");

        mockMvc.perform(get("/track").param("number", "ST-12345678")
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("tracking"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Sender phone")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("+1 555 0100")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Receiver phone")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("+1 555 0199")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Chikkaballapur")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Anantapur")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("is-complete")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("is-current")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("is-upcoming")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("tracking-background")));
    }

    @Test
    void routeLineRemainsVisibleWhenCheckpointsCannotBeLoaded() throws Exception {
        Parcel parcel = new Parcel();
        parcel.setTrackingNumber("ST-87654321");
        parcel.setSenderCity("Hyderabad");
        parcel.setReceiverCity("Bengaluru");
        parcel.setCurrentLocation("Telangana");
        when(service.track("ST-87654321")).thenReturn(parcel);
        when(service.events(parcel)).thenReturn(List.of());
        when(service.risk(parcel)).thenReturn("LOW RISK");
        when(service.routeCheckpoints(parcel)).thenThrow(
                new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Route provider unavailable."));
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");

        mockMvc.perform(get("/track").param("number", "ST-87654321")
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("route-stops route-fallback")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("class=\"route-line\"")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("style=\"width:50%\"")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Current location")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Telangana")));
    }
}
