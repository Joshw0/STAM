import React, { useState } from "react";

import {
    NavLink,
    Outlet,
    useNavigate
} from "react-router-dom";

import {
    LayoutDashboard,
    Gamepad,
    Tags,
    ShoppingBag,
    Users,
    CreditCard,
    MessageSquare,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    X,
    Bell
} from "lucide-react";

// NOTE: adjust this relative path to wherever you keep the logo
// (the same file used by the customer navbar, e.g. src/assets/).
import stamLogo from "../assets/stam_brand_logo.svg";

import "./AdminLayout.css";


const navigation = [
    {
        label: "Dashboard",
        icon: LayoutDashboard,
        path: "/admin/dashboard"
    },
    {
        label: "Games",
        icon: Gamepad,
        path: "/admin/games"
    },
    {
        label: "Categories",
        icon: Tags,
        path: "/admin/categories"
    },
    {
        label: "Orders",
        icon: ShoppingBag,
        path: "/admin/orders"
    },
    {
        label: "Customers",
        icon: Users,
        path: "/admin/customers"
    },
    {
        label: "Payments",
        icon: CreditCard,
        path: "/admin/payments"
    },
    {
        label: "Reviews",
        icon: MessageSquare,
        path: "/admin/reviews"
    },
    {
        label: "Reports",
        icon: BarChart3,
        path: "/admin/reports"
    },
    {
        label: "Settings",
        icon: Settings,
        path: "/admin/settings"
    }
];


function AdminLayout() {

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const navigate = useNavigate();


    const handleLogout = () => {

        localStorage.removeItem("admin_token");

        localStorage.removeItem("admin");

        navigate("/admin/login", {
            replace: true
        });

    };


    return (

        <div className="admin-shell">

            {sidebarOpen && (
                <div
                    className="admin-backdrop"
                    onClick={() => setSidebarOpen(false)}
                />
            )}


            <aside className={`admin-sidebar ${
                sidebarOpen ? "sidebar-open" : ""
            }`}>

                <div className="admin-brand">

                    <img
                        className="admin-logo"
                        src={stamLogo}
                        alt="STAM"
                        width="135"
                        height="36"
                        draggable="false"
                    />

                    <small>ADMIN</small>

                    <button
                        type="button"
                        className="mobile-close"
                        aria-label="Close menu"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <X size={20}/>
                    </button>

                </div>


                <nav className="admin-nav" aria-label="Admin navigation">

                    {navigation.map(item => {

                        const Icon = item.icon;

                        return (

                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/admin/customers"}
                                className={({ isActive }) =>
                                    `admin-nav-link ${
                                        isActive ? "active" : ""
                                    }`
                                }
                                onClick={() => setSidebarOpen(false)}
                            >

                                <Icon size={19}/>

                                <span>{item.label}</span>

                            </NavLink>

                        );

                    })}

                </nav>


                <button
                    type="button"
                    className="admin-logout"
                    onClick={handleLogout}
                >

                    <LogOut size={19}/>

                    Sign Out

                </button>

            </aside>


            <div className="admin-main">

                <header className="admin-topbar">

                    <button
                        type="button"
                        className="mobile-menu"
                        aria-label="Open menu"
                        onClick={() => setSidebarOpen(true)}
                    >
                        <Menu size={21}/>
                    </button>

                    <span className="admin-top-title">
                        STAM Marketplace Console
                    </span>

                    <div className="admin-top-actions">

                        <button
                            type="button"
                            className="admin-notification"
                            aria-label="Notifications"
                        >
                            <Bell size={19}/>
                        </button>

                        <div className="admin-profile">
                            <span className="admin-avatar">A</span>

                            <div>
                                <strong>Administrator</strong>
                                <small>STAM Admin</small>
                            </div>
                        </div>

                    </div>

                </header>


                <main className="admin-content">

                    <Outlet/>

                </main>

            </div>

        </div>

    );

}

export default AdminLayout;