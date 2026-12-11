package com.swifttrack.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:swifttrack-auth-flow;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
class RegistrationLoginFlowTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @Transactional
    void senderCanRegisterAndImmediatelySignIn() throws Exception {
        String email = "sender-" + UUID.randomUUID() + "@example.test";
        MockHttpSession session = new MockHttpSession();
        String csrfToken = csrfToken(session);

        mockMvc.perform(post("/register")
                        .session(session)
                        .param("_csrf", csrfToken)
                        .param("name", "Test Sender")
                        .param("email", email)
                        .param("phone", "1234567890")
                        .param("password", "correct-horse-42"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/sender/login?registered"));

        mockMvc.perform(post("/login")
                        .session(session)
                        .param("_csrf", csrfToken)
                        .param("loginPage", "sender")
                        .param("username", "  " + email + "  ")
                        .param("password", "correct-horse-42"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/dashboard"));

        mockMvc.perform(get("/dashboard").session(session))
                .andExpect(status().isOk());

        mockMvc.perform(post("/booking")
                        .session(session)
                        .param("_csrf", csrfToken(session))
                        .param("senderName", "Test Sender")
                        .param("senderPhone", "1234567890")
                        .param("senderAddress", "1 Sender Road")
                        .param("senderCity", "Austin")
                        .param("senderPostalCode", "78701")
                        .param("receiverName", "Test Receiver")
                        .param("receiverPhone", "0987654321")
                        .param("receiverEmail", "receiver@example.test")
                        .param("receiverAddress", "2 Receiver Road")
                        .param("receiverCity", "Dallas")
                        .param("receiverPostalCode", "75001")
                        .param("description", "Test parcel")
                        .param("weight", "1.5")
                        .param("category", "PARCEL")
                        .param("deliveryType", "EXPRESS")
                        .param("paymentType", "PREPAID"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/booking"));

        mockMvc.perform(get("/booking").session(session))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Shipment booked. Tracking number:")));
    }

    @Test
    @Transactional
    void receiverCanRegisterAndSignInFromReceiverLogin() throws Exception {
        String email = "receiver-" + UUID.randomUUID() + "@example.test";
        MockHttpSession session = new MockHttpSession();
        String csrfToken = csrfToken(session);

        mockMvc.perform(post("/receiver/register")
                        .session(session)
                        .param("_csrf", csrfToken)
                        .param("name", "Test Receiver")
                        .param("email", email)
                        .param("phone", "1234567890")
                        .param("password", "correct-horse-42"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/receiver/login?registered"));

        mockMvc.perform(post("/login")
                        .session(session)
                        .param("_csrf", csrfToken)
                        .param("loginPage", "receiver")
                        .param("username", email)
                        .param("password", "correct-horse-42"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/receiver"));

        mockMvc.perform(get("/receiver").session(session))
                .andExpect(status().isOk());
    }

    private String csrfToken(MockHttpSession session) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
    }
}
