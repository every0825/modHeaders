const globalSwitch = document.getElementById("global-switch");
const profileSelect = document.getElementById("profile-select");
const headersList = document.getElementById("headers-list");
const addHeaderBtn = document.getElementById("add-header-btn");
// 已移除 deleteProfileBtn 引用

let currentProfileId = null;
let groups = [];
let globalEnabled = true;

function shortId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

async function loadStorage() {
  const data = await chrome.storage.local.get(["groups", "globalEnabled"]);
  groups = data.groups || [];
  globalEnabled = data.globalEnabled !== false;
  if (groups.length === 0) {
    groups.push({
      id: shortId(),
      name: "默认配置",
      enabled: true,
      headers: []
    });
    await chrome.storage.local.set({ groups });
  }
  if (!currentProfileId || !groups.find(g => g.id === currentProfileId)) {
    currentProfileId = groups[0].id;
  }
}

async function saveAndUpdate() {
  await chrome.storage.local.set({ groups, globalEnabled });
}

function getCurrentGroup() {
  return groups.find(g => g.id === currentProfileId) || groups[0];
}

function normalizeHeader(header) {
  if (header.enabled === undefined) {
    header.enabled = true;
  }
  return header;
}

async function render() {
  await loadStorage();

  globalSwitch.checked = globalEnabled;

  profileSelect.innerHTML = "";
  groups.forEach(g => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = g.name + (g.enabled ? "" : "");
    if (g.id === currentProfileId) opt.selected = true;
    profileSelect.appendChild(opt);
  });

  const group = getCurrentGroup();
  if (!group.headers) group.headers = [];
  group.headers = group.headers.map(normalizeHeader);

  headersList.innerHTML = "";
  if (group.headers.length === 0) {
    headersList.innerHTML = '<div class="empty">暂无请求头，点击下方添加</div>';
  } else {
    group.headers.forEach((h, index) => {
      const row = document.createElement("div");
      row.className = "header-row" + (h.enabled ? "" : " disabled");

      const toggleLabel = document.createElement("label");
      toggleLabel.className = "small-switch";
      const toggleInput = document.createElement("input");
      toggleInput.type = "checkbox";
      toggleInput.checked = h.enabled;
      toggleInput.addEventListener("change", (e) => {
        group.headers[index].enabled = e.target.checked;
        if (e.target.checked) {
          row.classList.remove("disabled");
        } else {
          row.classList.add("disabled");
        }
        saveAndUpdate();
      });
      toggleLabel.appendChild(toggleInput);
      const toggleSlider = document.createElement("span");
      toggleSlider.className = "small-slider";
      toggleLabel.appendChild(toggleSlider);

      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.placeholder = "名称";
      nameInput.value = h.name;
      nameInput.addEventListener("input", () => updateHeader(index, "name", nameInput.value));

      const valueInput = document.createElement("input");
      valueInput.type = "text";
      valueInput.placeholder = "值";
      valueInput.value = h.value;
      valueInput.addEventListener("input", () => updateHeader(index, "value", valueInput.value));

      const removeBtn = document.createElement("button");
      removeBtn.className = "remove-btn";
      removeBtn.innerHTML = "×";
      removeBtn.addEventListener("click", () => removeHeader(index));

      row.appendChild(toggleLabel);
      row.appendChild(nameInput);
      row.appendChild(valueInput);
      row.appendChild(removeBtn);
      headersList.appendChild(row);
    });
  }
}

async function updateHeader(index, field, val) {
  const group = getCurrentGroup();
  if (!group.headers) group.headers = [];
  group.headers[index] = normalizeHeader(group.headers[index]);
  group.headers[index][field] = val.trim();
  await saveAndUpdate();
}

async function removeHeader(index) {
  const group = getCurrentGroup();
  group.headers.splice(index, 1);
  await saveAndUpdate();
  render();
}

addHeaderBtn.addEventListener("click", async () => {
  const group = getCurrentGroup();
  if (!group.headers) group.headers = [];
  group.headers.push({ name: "", value: "", enabled: true });
  await saveAndUpdate();
  render();
  const inputs = document.querySelectorAll(".header-row input[type='text']");
  if (inputs.length >= 2) {
    const newNameInput = inputs[inputs.length - 2];
    newNameInput.focus();
  }
});

globalSwitch.addEventListener("change", async (e) => {
  globalEnabled = e.target.checked;
  await saveAndUpdate();
});

profileSelect.addEventListener("change", async (e) => {
  currentProfileId = e.target.value;
  render();
});

// 已移除删除配置组的事件监听

render();