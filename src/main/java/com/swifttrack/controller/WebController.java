package com.swifttrack.controller;

import com.swifttrack.dto.AdminShipmentUpdateRequest;
import com.swifttrack.entity.Parcel;
import com.swifttrack.entity.User;
import com.swifttrack.service.SwiftTrackService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.dao.DataAccessException;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.List;

@Controller
public class WebController {
    private static final Logger logger = LoggerFactory.getLogger(WebController.class);

    private final SwiftTrackService service;

    public WebController(SwiftTrackService service) {
        this.service = service;
    }

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("parcel", new Parcel());
        model.addAttribute("active", "home");
        return "home";
    }

    @GetMapping({"/login", "/sender/login"})
    public String senderLogin(Model model) {
        model.addAttribute("loginType", "Sender");
        model.addAttribute("navigationSection", "sender");
        model.addAttribute("registerPath", "/register");
        return "login";
    }

    @GetMapping("/receiver/login")
    public String receiverLogin(Model model) {
        model.addAttribute("loginType", "Receiver");
        model.addAttribute("navigationSection", "receiver");
        model.addAttribute("registerPath", "/receiver/register");
        return "login";
    }

    @GetMapping("/admin/login")
    public String adminLogin(Model model) {
        model.addAttribute("loginType", "Admin");
        model.addAttribute("navigationSection", "admin");
        model.addAttribute("registerPath", null);
        return "login";
    }

    @GetMapping({"/register", "/sender/register"})
    public String registerSender(Model model) {
        model.addAttribute("user", new User());
        model.addAttribute("accountType", "Sender");
        model.addAttribute("registerPath", "/register");
        model.addAttribute("loginPath", "/sender/login");
        return "register";
    }

    @PostMapping({"/register", "/sender/register"})
    public String registerSender(@Valid @ModelAttribute("user") User user, BindingResult result, Model model) {
        return register(user, result, model, User.Role.SENDER);
    }

    @GetMapping("/receiver/register")
    public String registerReceiver(Model model) {
        model.addAttribute("user", new User());
        model.addAttribute("accountType", "Receiver");
        model.addAttribute("registerPath", "/receiver/register");
        model.addAttribute("loginPath", "/receiver/login");
        return "register";
    }

    @PostMapping("/receiver/register")
    public String registerReceiver(@Valid @ModelAttribute("user") User user, BindingResult result, Model model) {
        return register(user, result, model, User.Role.RECEIVER);
    }

    private String register(User user, BindingResult result, Model model, User.Role role) {
        model.addAttribute("accountType", role == User.Role.RECEIVER ? "Receiver" : "Sender");
        model.addAttribute("registerPath", role == User.Role.RECEIVER ? "/receiver/register" : "/register");
        model.addAttribute("loginPath", role == User.Role.RECEIVER ? "/receiver/login" : "/sender/login");
        if (result.hasErrors()) {
            return "register";
        }
        try {
            service.register(user, role);
            return "redirect:" + (role == User.Role.RECEIVER ? "/receiver/login" : "/sender/login") + "?registered";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("error", ex.getMessage());
            return "register";
        }
    }

    @GetMapping("/track")
    public String track(@RequestParam(required = false) String number, Model model) {
        Parcel parcel = number == null ? null : service.track(number);
        model.addAttribute("parcel", parcel);
        model.addAttribute("navigationSection", "track");
        if (parcel != null) {
            model.addAttribute("events", service.events(parcel));
            model.addAttribute("risk", service.risk(parcel));
            List<String> checkpoints = List.of();
            try {
                checkpoints = service.routeCheckpoints(parcel);
            } catch (ResponseStatusException exception) {
                model.addAttribute("routeError", exception.getReason());
            }
            model.addAttribute("routeCheckpoints", checkpoints);
            model.addAttribute("currentCheckpointIndex", parcel.getCurrentCheckpointIndex());
        }
        return "tracking";
    }

    @GetMapping("/dashboard")
    public String dashboard(Authentication authentication, Model model) {
        User user = service.user(authentication.getName());
        if (user.getRole() == User.Role.ADMIN) {
            return "redirect:/admin";
        }
        if (user.getRole() == User.Role.DELIVERY_AGENT) {
            return "redirect:/agent";
        }
        if (user.getRole() == User.Role.RECEIVER) {
            return "redirect:/receiver";
        }
        if (user.getRole() != User.Role.CUSTOMER && user.getRole() != User.Role.SENDER) {
            return "redirect:/login?error";
        }
        model.addAttribute("user", user);
        model.addAttribute("parcels", service.customerParcels(user));
        model.addAttribute("notifications", service.notifications(user));
        model.addAttribute("unread", service.unread(user));
        return "dashboard";
    }

    @GetMapping("/receiver")
    public String receiverDashboard(Authentication authentication, Model model) {
        User receiver = service.user(authentication.getName());
        model.addAttribute("user", receiver);
        model.addAttribute("parcels", service.receiverParcels(receiver));
        model.addAttribute("notifications", service.notifications(receiver));
        model.addAttribute("unread", service.unread(receiver));
        return "receiver";
    }

    @InitBinder("parcel")
    void restrictParcelBinding(WebDataBinder binder) {
        binder.setAllowedFields(
                "senderName", "senderPhone", "senderAddress", "senderCity", "senderPostalCode",
                "receiverName", "receiverPhone", "receiverEmail", "receiverAddress", "receiverCity",
                "receiverPostalCode", "description", "weight", "category", "deliveryType", "paymentType");
    }

    @GetMapping("/booking")
    public String booking(Authentication authentication, Model model) {
        User sender = service.user(authentication.getName());
        Parcel parcel = new Parcel();
        parcel.setSenderName(sender.getName());
        parcel.setSenderPhone(sender.getPhone());
        model.addAttribute("parcel", parcel);
        return "booking";
    }

    @PostMapping("/booking")
    public String book(@Valid @ModelAttribute("parcel") Parcel parcel, BindingResult result,
                       Authentication authentication, Model model, RedirectAttributes redirectAttributes) {
        if (parcel.getReceiverEmail() == null || parcel.getReceiverEmail().isBlank()) {
            result.rejectValue("receiverEmail", "required", "Receiver email is required.");
        }
        if (result.hasErrors()) {
            model.addAttribute("error", "Please correct the highlighted booking details.");
            return "booking";
        }
        try {
            Parcel booked = service.book(parcel, service.user(authentication.getName()));
            redirectAttributes.addFlashAttribute("bookedTrackingNumber", booked.getTrackingNumber());
            return "redirect:/booking";
        } catch (DataAccessException exception) {
            logger.error("Booking could not be completed because a database operation failed.", exception);
            model.addAttribute("error",
                    "Booking could not be saved due to a database error. Your entered details are preserved; please try again.");
        }
        return "booking";
    }

    @GetMapping("/admin")
    public String admin(@RequestParam(required = false) String q, Model model) {
        model.addAttribute("parcels", service.searchShipments(q));
        model.addAttribute("query", q);
        model.addAttribute("senders", service.senderCount());
        model.addAttribute("receivers", service.count(User.Role.RECEIVER));
        model.addAttribute("agents", service.count(User.Role.DELIVERY_AGENT));
        model.addAttribute("total", service.all().size());
        model.addAttribute("active", service.activeCount());
        model.addAttribute("delivered", service.deliveredCount());
        model.addAttribute("delayed", service.status(Parcel.Status.DELAYED));
        model.addAttribute("statuses", Parcel.Status.values());
        return "admin";
    }

    @PostMapping("/admin/shipments/{id}/update")
    public String updateAdminShipment(@PathVariable Long id,
                                      @Valid @ModelAttribute AdminShipmentUpdateRequest request,
                                      BindingResult result,
                                      Authentication authentication,
                                      RedirectAttributes redirectAttributes) {
        if (result.hasErrors()) {
            redirectAttributes.addFlashAttribute("error", "Please enter a valid status, location, and delivery time window.");
            return "redirect:/admin";
        }
        try {
            service.updateShipment(id, request, service.user(authentication.getName()));
            redirectAttributes.addFlashAttribute("success", "Shipment update published to sender and receiver.");
        } catch (org.springframework.web.server.ResponseStatusException | IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("error", ex.getMessage());
        }
        return "redirect:/admin";
    }

    @GetMapping("/agent")
    public String agent(Authentication authentication, Model model) {
        model.addAttribute("parcels", service.agentParcels(service.user(authentication.getName())));
        return "agent";
    }
}
