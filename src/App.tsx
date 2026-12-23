import React, { useEffect, useState, Suspense, lazy } from "react";
import {
  AppBar,
  Toolbar,
  Button,
  Container,
  IconButton,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Drawer,
  List,
  ListItem,
  ListItemText,
  useMediaQuery,
  TextField,
  Card,
  ListItemIcon,
  CircularProgress,
} from "@mui/material";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  Add,
  CalendarToday,
  ListAltTwoTone,
  Menu as MenuIcon,
  Person,
  Search,
} from "@mui/icons-material";
import RecipeList from "./RecipeList/RecipeList.js";
import { useApplicationContext } from "./Components/ApplicationContext/useApplicationContext.js";
import { translate } from "./utils.js";
import moment from "moment";
import { signInWithGoogle } from "./main.js";
import { useBusy } from "./Busy/BusyContext.js";
import UpdatePopup from "./Components/UpdatePopup/UpdatePopup.js";

const RecipeScraper = lazy(() => import("./RecipeScraper/RecipeScraper.js"));
const ViewRecipe = lazy(() => import("./ViewRecipe/ViewRecipe.js"));
const EditRecipe = lazy(() => import("./EditRecipe/EditRecipe.js"));
const UserProfile = lazy(() => import("./UserProfile/UserProfile.js"));
const WeekCalendar = lazy(() => import("./WeekCalendar/WeekCalendar.js"));
const LeftoversPage = lazy(() => import('./Leftovers/LeftoversPage.js'));

function App() {

  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  const navigate = useNavigate();
  const { language, user, todaysRecipe } =
    useApplicationContext();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileAnchorEl, setMobileAnchorEl] = useState<null | HTMLElement>(
    null
  );
  const isMobile = useMediaQuery("(max-width:1100px)");

  const { showBusy, hideBusy } = useBusy();


  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) return;

        reg.onupdatefound = () => {
          const newWorker = reg.installing;
          if (!newWorker) return;

          newWorker.onstatechange = () => {
            if (
              newWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              setWaitingWorker(newWorker);
              setUpdateAvailable(true);
            }
          };
        };
      });
    }
  }, []);

  const reloadApp = () => {
    waitingWorker?.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
    setUpdateAvailable(false);

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      window.location.reload();
    });
  };


  // Preserve original humanize
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const originalHumanize = (moment.duration as any).fn.humanize;

  // Override the humanize function
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (moment.duration as any).fn.humanize = function (withSuffix: boolean) {
    const durationMinutes = this.asMinutes();
    if (durationMinutes < 60) {
      return `${Math.round(durationMinutes)} min`;
    } else {
      return originalHumanize.call(this, withSuffix);
    }
  };


  const handleMobileMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setMobileAnchorEl(event.currentTarget);
  };

  const handleMobileMenuClose = () => {
    setMobileAnchorEl(null);
  };
  const [showLogin, setShowLogin] = useState(false);

  // Delay showing the login prompt to avoid a brief flicker while auth state initializes
  React.useEffect(() => {
    showBusy();
    const timer = setTimeout(() => {
      setShowLogin(true);
      hideBusy();
    }, 1);
    if (user) {
      setShowLogin(false);
    }
    return () => clearTimeout(timer);
  }, [user, showBusy, hideBusy]);


  if (user === null && showLogin) {
    return (
      <Container
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <Card style={{ padding: "20px", textAlign: "center" }}>
          <Typography variant="h5" component="div" gutterBottom>
            {translate("login", language)}
          </Typography>
          <IconButton color="inherit" onClick={signInWithGoogle}>
            <Person />
          </IconButton>
        </Card>
      </Container>
    );
  }

  return (
    <>
      <UpdatePopup
        open={updateAvailable}
        onReload={reloadApp}
        onClose={() => setUpdateAvailable(false)}
      />
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            <Link to="/" style={{ textDecoration: "none", color: "inherit" }}>
              {translate("title", language)}
            </Link>
          </Typography>

          {!isMobile && (
            <>
              {
                <Button color="inherit" onClick={() => navigate("/list")} startIcon={<ListAltTwoTone />} style={{ marginRight: "10px" }}>
                  {translate("listView", language)}
                </Button>
              }
              <Button color="inherit" onClick={() => navigate("/scraper")} startIcon={<Add />} style={{ marginRight: "10px" }}>
                {translate("add", language)}
              </Button>
              <Button color="inherit" onClick={() => navigate("/calendar")} startIcon={<CalendarToday />} style={{ marginRight: "10px" }}>
                {translate("calendar", language)}
              </Button>
              <Button color="inherit" onClick={() => navigate("/leftovers")} startIcon={<ListAltTwoTone />} style={{ marginRight: "10px" }}>
                {translate('leftovers', language)}
              </Button>
              <SearchField />
            </>
          )}
          {isMobile && (
            <>
              <IconButton
                edge="start"
                color="inherit"
                aria-label="menu"
                onClick={handleMobileMenuClick}
              >
                <MenuIcon />
              </IconButton>
              <Menu
                anchorEl={mobileAnchorEl}
                open={Boolean(mobileAnchorEl)}
                onClose={handleMobileMenuClose}
              >
                {
                  todaysRecipe && <MenuItem
                    onClick={() => {
                      navigate("/list");
                      handleMobileMenuClose();
                    }}
                  >
                    <ListItemIcon>
                      <ListAltTwoTone fontSize="small" />
                    </ListItemIcon>
                    <Typography variant="inherit">
                      {translate("listView", language)}
                    </Typography>
                  </MenuItem>
                }
                <MenuItem
                  onClick={() => {
                    navigate("/scraper");
                    handleMobileMenuClose();
                  }}
                >
                  <ListItemIcon>
                    <Add fontSize="small" />
                  </ListItemIcon>
                  <Typography variant="inherit">
                    {translate("add", language)}
                  </Typography>
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    navigate("/calendar");
                    handleMobileMenuClose();
                  }}
                >
                  <ListItemIcon>
                    <CalendarToday fontSize="small" />
                  </ListItemIcon>
                  <Typography variant="inherit">
                    {translate("calendar", language)}
                  </Typography>
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    navigate("/leftovers");
                    handleMobileMenuClose();
                  }}
                >
                  <ListItemIcon>
                    <ListAltTwoTone fontSize="small" />
                  </ListItemIcon>
                  <Typography variant="inherit">
                    {translate("leftovers", language)}
                  </Typography>
                </MenuItem>
                <MenuItem>
                  <SearchField />
                </MenuItem>
              </Menu>
              <Drawer
                anchor="right"
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
              >
                <List>
                  <ListItem component={Link} to="/">
                    <ListItemText primary={translate("home", language)} />
                  </ListItem>
                  <ListItem component={Link} to="/scraper">
                    <ListItemText primary={translate("add", language)} />
                  </ListItem>
                  <ListItem component={Link} to="/leftovers">
                    <ListItemText primary={translate("leftovers", language)} />
                  </ListItem>
                </List>
              </Drawer>
            </>
          )}
          <div style={{ marginLeft: "auto" }}>
            {user && user.photoURL ? (
              <IconButton color="inherit" onClick={() => navigate("/profile")}>
                <Avatar
                  src={user.photoURL}
                  alt={translate('userAvatarAlt', language)}
                  style={{ width: "40px", height: "40px", marginRight: "10px" }}
                />
              </IconButton>
            ) : (
              <IconButton color="inherit" onClick={signInWithGoogle}>
                <Person />
              </IconButton>
            )}
          </div>
        </Toolbar>
      </AppBar>
      <Container style={{ marginTop: "10px" }}>
        <Suspense fallback={<CircularProgress style={{ display: "block", margin: "40px auto" }} />}>
          <Routes>
          <Route
            path="/"
            element={
              todaysRecipe
                ? (() => {
                  if (todaysRecipe === 'leftovers') {
                    return <Navigate to="/leftovers" />;
                  }
                  if (todaysRecipe.startsWith('leftovers:')) {
                    const recipeId = todaysRecipe.replace('leftovers:', '');
                    return <Navigate to={`/leftovers?recipeId=${encodeURIComponent(recipeId)}`} />;
                  }
                  return <Navigate to={`/recipe/${encodeURIComponent(todaysRecipe)}`} />;
                })()
                : <RecipeList />
            }
          />
          <Route path="/list" element={<RecipeList />} />
          <Route path="/recipes" element={<RecipeList />} />
          <Route path="/scraper" element={<RecipeScraper />} />
          <Route path="/recipe/:id" element={<ViewRecipe />} />
          <Route path="/recipe/:id/edit" element={<EditRecipe />} />
          <Route path="/search/:searchQuery" element={<RecipeList />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/calendar" element={<WeekCalendar />} />
          <Route path="/leftovers" element={<LeftoversPage />} />
          </Routes>
        </Suspense>
      </Container>
    </>

  );
}

const SearchField: React.FC = () => {
  const navigate = useNavigate();
  const { language } = useApplicationContext();
  return (
    <>
      <TextField
        id="mainSearch"
        variant="outlined"
        placeholder={translate("search", language)}
        size="small"
        style={{ marginRight: "10px" }}
        onKeyPress={(event) => {
          if (event.key === "Enter") {
            const value = (event.target as HTMLInputElement).value;
            if (value) {
              navigate(`/search/${value}`);
            } else {
              navigate("/");
            }
          }
        }}
      />
      <Button
        color="inherit"
        onClick={() => {
          const value = (
            document.getElementById("mainSearch") as HTMLInputElement
          ).value;
          if (value) {
            navigate(`/search/${value}`);
          } else {
            navigate("/");
          }
        }}
        size="small"
      >
        <Search fontSize="small" />
      </Button>
    </>
  );
};

export default App;

