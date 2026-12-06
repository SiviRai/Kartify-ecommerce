package com.kartify.ecommerce.admincontrollers;

import com.kartify.ecommerce.adminservices.AdminBusinessService;
import com.kartify.ecommerce.dto.BusinessReportResponse;
import com.kartify.ecommerce.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

@RestController
@RequestMapping({"/admin/business", "/api/admin/business"})
public class AdminBusinessController {

    private final AdminBusinessService adminBusinessService;

    public AdminBusinessController(AdminBusinessService adminBusinessService) {
        this.adminBusinessService = adminBusinessService;
    }

    @GetMapping("/daily")
    public BusinessReportResponse getDailyReport(@RequestParam(required = false) String date) {
        LocalDate target = LocalDate.now();
        if (date != null && !date.isBlank()) {
            try {
                target = LocalDate.parse(date.trim());
            } catch (DateTimeParseException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Date must be in YYYY-MM-DD format.");
            }
        }
        return adminBusinessService.getDailyReport(target);
    }

    @GetMapping("/monthly")
    public BusinessReportResponse getMonthlyReport(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        return adminBusinessService.getMonthlyReport(m, y);
    }

    @GetMapping("/yearly")
    public BusinessReportResponse getYearlyReport(@RequestParam(required = false) Integer year) {
        int y = year != null ? year : LocalDate.now().getYear();
        return adminBusinessService.getYearlyReport(y);
    }

    @GetMapping("/overall")
    public BusinessReportResponse getOverallReport() {
        return adminBusinessService.getOverallReport();
    }
}
