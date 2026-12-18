
import React from "react";
import { NavLink } from "react-router-dom";
import "./CustomerSidebar.css";

function CustomerSidebar() {
    const menuItems = [
        {
            title: "Profile",
            path: "/user/profile",
            icon: "person",
        },
        {
            title: "Order History",
            path: "",
            icon: "receipt_long",
        },
        {
            title: "Security Settings",
            path: "/user/change-password",
            icon: "shield_lock",
        },
    ];

    return (
        <aside className="customer-sidebar">

            <span className="customer-sidebar-heading">
                ACCOUNT
            </span>

            <nav className="customer-sidebar-nav">

                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/customer/profile"}
                        className={({ isActive }) =>
                            `customer-sidebar-link ${
                                isActive ? "active" : ""
                            }`
                        }
                    >
                        <span className="material-symbols-outlined">
                            {item.icon}
                        </span>

                        <span>{item.title}</span>
                    </NavLink>
                ))}

            </nav>

        </aside>
    );
}

export default CustomerSidebar;
