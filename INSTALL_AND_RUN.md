To install and run VaultUnlock on a Raspberry Pi 5:

Open a terminal and run the following commands exactly in order.

sudo apt update && sudo apt install -y git nodejs npm
cd ~
git clone https://github.com/altarr/vaultunlock.git
cd vaultunlock
npm install
npm run build
sudo npm install -g serve
serve -s dist -l 5173 &

Open a browser on the Pi and go to http://localhost:5173
Or from another device on the same network use http://PI_IP_ADDRESS:5173

To stop the server:
pkill -f "serve -s dist"

To update to the latest version later:
cd ~/vaultunlock
git pull
npm install
npm run build
pkill -f "serve -s dist" || true
serve -s dist -l 5173 &

Optional automatic startup on boot:
printf "%s\n" "[Unit]
Description=VaultUnlock Web App
After=network.target

[Service]
User=$USER
WorkingDirectory=/home/$USER/vaultunlock
ExecStart=/usr/bin/serve -s dist -l 5173
Restart=always

[Install]
WantedBy=multi-user.target" | sudo tee /etc/systemd/system/vaultunlock.service

sudo systemctl enable vaultunlock
sudo systemctl start vaultunlock
sudo systemctl status vaultunlock

The app runs on port 5173. You can access it locally or across your network using the Pi’s IP address. If you wish to rebuild or update later, repeat the git pull, npm install, npm run build, and serve commands. To keep it running without a terminal, rely on the systemd service created above.
