import {
  Banknote,
  Calendar,
  CheckSquare,
  FileText,
  Home,
  Lightbulb,
  Settings,
  Users,
} from "lucide-react";

export const primaryNavigation = [
  { href: "/dashboard", label: "Dashboard", description: "Overview", icon: Home },
  { href: "/evaluate", label: "Evaluate Idea", description: "AI scoring", icon: Lightbulb },
  { href: "/ideas", label: "My Ideas", description: "Pipeline", icon: Users },
  { href: "/management", label: "Command Centre", description: "Operations", icon: Settings },
] as const;

export const operationsNavigation = [
  { href: "/management/finance", label: "Finance", description: "Budgets", icon: Banknote },
  { href: "/management/tasks", label: "Tasks", description: "Execution", icon: CheckSquare },
  { href: "/management/notes", label: "Notes", description: "Context", icon: FileText },
  { href: "/management/calendar", label: "Calendar", description: "Schedule", icon: Calendar },
] as const;
