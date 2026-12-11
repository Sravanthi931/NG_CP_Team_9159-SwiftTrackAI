package com.swifttrack.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.List;
import java.util.Map;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class MySqlEnumColumnMigration implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(MySqlEnumColumnMigration.class);
    private static final Map<String, List<String>> ENUM_COLUMNS = Map.of(
            "users", List.of("role"),
            "parcels", List.of("status", "delivery_type", "payment_type"),
            "tracking_history", List.of("status")
    );

    private final DataSource dataSource;

    public MySqlEnumColumnMigration(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            if (!"MySQL".equalsIgnoreCase(connection.getMetaData().getDatabaseProductName())) {
                return;
            }

            for (Map.Entry<String, List<String>> table : ENUM_COLUMNS.entrySet()) {
                for (String column : table.getValue()) {
                    migrateIfEnum(connection, table.getKey(), column);
                }
            }
        }
    }

    private void migrateIfEnum(Connection connection, String table, String column) throws Exception {
        String dataType;
        String nullable;
        String columnDefault;
        try (PreparedStatement query = connection.prepareStatement(
                "SELECT DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT "
                        + "FROM information_schema.COLUMNS "
                        + "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?")) {
            query.setString(1, table);
            query.setString(2, column);
            try (ResultSet result = query.executeQuery()) {
                if (!result.next()) {
                    return;
                }
                dataType = result.getString("DATA_TYPE");
                nullable = result.getString("IS_NULLABLE");
                columnDefault = result.getString("COLUMN_DEFAULT");
            }
        }
        if (!"enum".equalsIgnoreCase(dataType)) {
            return;
        }

        String nullability = "YES".equalsIgnoreCase(nullable) ? " NULL" : " NOT NULL";
        String defaultClause = columnDefault == null ? "" : " DEFAULT " + sqlString(columnDefault);
        String alterSql = "ALTER TABLE `" + table + "` MODIFY COLUMN `" + column
                + "` VARCHAR(64)" + nullability + defaultClause;
        try (Statement statement = connection.createStatement()) {
            statement.execute(alterSql);
        }
        logger.info("Migrated MySQL ENUM column {}.{} to VARCHAR(64).", table, column);
    }

    private static String sqlString(String value) {
        if (value.length() >= 2 && value.startsWith("'") && value.endsWith("'")) {
            return value;
        }
        return "'" + value.replace("'", "''") + "'";
    }
}
