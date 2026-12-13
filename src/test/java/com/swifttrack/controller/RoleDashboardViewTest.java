package com.swifttrack.controller;

import com.swifttrack.entity.Parcel;
import com.swifttrack.entity.User;
import com.swifttrack.service.SwiftTrackService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.DefaultCsrfToken;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@WebMvcTest(WebController.class)
@AutoConfigureMockMvc(addFilters = false)
class RoleDashboardViewTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SwiftTrackService service;

    @Test
    void senderDashboardRendersShipmentCounts() throws Exception {
        User sender = new User("Sender", "sender@example.com", "111", "hashed", User.Role.SENDER);
        when(service.user("sender@example.com")).thenReturn(sender);
        when(service.customerParcels(sender)).thenReturn(List.of());
        when(service.notifications(sender)).thenReturn(List.of());
        when(service.unread(sender)).thenReturn(0L);
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");

        mockMvc.perform(get("/dashboard").principal(authentication("sender@example.com"))
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("dashboard"))
                .andExpect(content().string(containsString("SENDER CONTROL ROOM")))
                .andExpect(content().string(containsString("SwiftTrack assistant")))
                .andExpect(content().string(containsString("data-chat-conversation")))
                .andExpect(content().string(containsString("data-chat-language=\"en\"")))
                .andExpect(content().string(containsString("data-chat-language=\"te\"")))
                .andExpect(content().string(containsString("data-chat-language=\"hi\"")))
                .andExpect(content().string(containsString("/js/chatbot-engine.js")))
                .andExpect(content().string(containsString("data-chat-microphone")))
                .andExpect(content().string(containsString("data-chat-replay")));
    }

    @Test
    void receiverDashboardRendersOnlyItsShipmentList() throws Exception {
        User receiver = new User("Receiver", "receiver@example.com", "222", "hashed", User.Role.RECEIVER);
        when(service.user("receiver@example.com")).thenReturn(receiver);
        when(service.receiverParcels(receiver)).thenReturn(List.of());
        when(service.notifications(receiver)).thenReturn(List.of());
        when(service.unread(receiver)).thenReturn(0L);

        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");
        mockMvc.perform(get("/receiver").principal(authentication("receiver@example.com"))
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("receiver"))
                .andExpect(content().string(containsString("Shipments addressed to me")))
                .andExpect(content().string(containsString("SwiftTrack assistant")))
                .andExpect(content().string(containsString("data-chat-conversation")))
                .andExpect(content().string(containsString("data-chat-language=\"en\"")))
                .andExpect(content().string(containsString("data-chat-language=\"te\"")))
                .andExpect(content().string(containsString("data-chat-language=\"hi\"")))
                .andExpect(content().string(containsString("/js/chatbot-engine.js")))
                .andExpect(content().string(containsString("data-chat-microphone")))
                .andExpect(content().string(containsString("data-chat-replay")));
    }

    @Test
    void senderLoginPageKeepsItsLoginType() throws Exception {
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");

        mockMvc.perform(get("/sender/login")
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("login"))
                .andExpect(content().string(containsString("name=\"loginPage\" value=\"sender\"")))
                .andExpect(content().string(containsString("login-page login-sender")))
                .andExpect(content().string(not(containsString("href=\"/receiver/login\""))))
                .andExpect(content().string(not(containsString("href=\"/admin/login\""))))
                .andExpect(content().string(containsString("Forgot password?")));
    }

    @Test
    void receiverLoginPageKeepsItsRoleAndHidesOtherLoginChoices() throws Exception {
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");

        mockMvc.perform(get("/receiver/login")
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("login"))
                .andExpect(content().string(containsString("name=\"loginPage\" value=\"receiver\"")))
                .andExpect(content().string(containsString("login-page login-receiver")))
                .andExpect(content().string(not(containsString("href=\"/sender/login\""))))
                .andExpect(content().string(not(containsString("href=\"/admin/login\""))));
    }

    @Test
    void adminLoginPageKeepsItsRoleAndHidesOtherLoginChoices() throws Exception {
        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");

        mockMvc.perform(get("/admin/login")
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("login"))
                .andExpect(content().string(containsString("name=\"loginPage\" value=\"admin\"")))
                .andExpect(content().string(containsString("login-page login-admin")))
                .andExpect(content().string(not(containsString("href=\"/sender/login\""))))
                .andExpect(content().string(not(containsString("href=\"/receiver/login\""))));
    }

    @Test
    void adminDashboardRendersUpdateControlsForStoredShipments() throws Exception {
        User sender = new User("Sender", "sender@example.com", "111", "hashed", User.Role.SENDER);
        Parcel parcel = new Parcel();
        parcel.setTrackingNumber("ST-12345678");
        parcel.setCustomer(sender);
        parcel.setSenderName("Sender");
        parcel.setReceiverName("Receiver");
        parcel.setReceiverPhone("222");
        parcel.setReceiverEmail("receiver@example.com");
        parcel.setReceiverAddress("Delivery address");
        parcel.setSenderAddress("Pickup address");
        parcel.setDescription("Parcel");
        when(service.searchShipments(null)).thenReturn(List.of(parcel));
        when(service.all()).thenReturn(List.of(parcel));
        when(service.senderCount()).thenReturn(1L);
        when(service.count(User.Role.RECEIVER)).thenReturn(0L);
        when(service.count(User.Role.DELIVERY_AGENT)).thenReturn(0L);
        when(service.activeCount()).thenReturn(1L);
        when(service.deliveredCount()).thenReturn(0L);
        when(service.status(Parcel.Status.DELAYED)).thenReturn(0L);

        CsrfToken csrf = new DefaultCsrfToken("X-CSRF-TOKEN", "_csrf", "test-token");
        mockMvc.perform(get("/admin").principal(authentication("admin@example.com"))
                        .requestAttr(CsrfToken.class.getName(), csrf)
                        .requestAttr("_csrf", csrf))
                .andExpect(status().isOk())
                .andExpect(view().name("admin"))
                .andExpect(content().string(containsString("ST-12345678")))
                .andExpect(content().string(containsString("Publish update")));
    }

    private static UsernamePasswordAuthenticationToken authentication(String email) {
        return new UsernamePasswordAuthenticationToken(email, "", List.of());
    }
}
